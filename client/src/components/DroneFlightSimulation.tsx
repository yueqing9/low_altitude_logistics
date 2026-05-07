'use client';

import { useEffect, useRef, useState } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { Play, Pause, RotateCcw, Plus, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RoutePoint {
  lng: number;
  lat: number;
  altitude: number;
}

interface DroneFlightSimulationProps {
  map: MapLibreMap | null;
  routePoints: RoutePoint[];
  onSimulationStart?: () => void;
  onSimulationEnd?: () => void;
}

export default function DroneFlightSimulation({
  map,
  routePoints,
  onSimulationStart,
  onSimulationEnd,
}: DroneFlightSimulationProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [dronePosition, setDronePosition] = useState<RoutePoint | null>(null);
  const [flightStats, setFlightStats] = useState({
    distance: 0,
    altitude: 0,
    speed: 0,
    time: 0,
  });

  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);
  const totalDistanceRef = useRef<number>(0);
  const droneSourceRef = useRef<boolean>(false);
  const droneLayerRef = useRef<boolean>(false);

  // 计算两点之间的距离（使用 Haversine 公式）
  const calculateDistance = (p1: RoutePoint, p2: RoutePoint): number => {
    const R = 6371; // 地球半径（公里）
    const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
    const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((p1.lat * Math.PI) / 180) *
        Math.cos((p2.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // 计算总路程
  useEffect(() => {
    if (routePoints.length < 2) return;

    let total = 0;
    for (let i = 0; i < routePoints.length - 1; i++) {
      total += calculateDistance(routePoints[i], routePoints[i + 1]);
    }
    totalDistanceRef.current = total;
  }, [routePoints]);

  // 根据进度获取无人机位置
  const getPositionAtProgress = (p: number): RoutePoint | null => {
    if (routePoints.length < 2) return null;

    let accumulatedDistance = 0;
    const targetDistance = p * totalDistanceRef.current;

    for (let i = 0; i < routePoints.length - 1; i++) {
      const p1 = routePoints[i];
      const p2 = routePoints[i + 1];
      const segmentDistance = calculateDistance(p1, p2);

      if (accumulatedDistance + segmentDistance >= targetDistance) {
        // 在这个线段上
        const segmentProgress =
          segmentDistance > 0 ? (targetDistance - accumulatedDistance) / segmentDistance : 0;

        return {
          lng: p1.lng + (p2.lng - p1.lng) * segmentProgress,
          lat: p1.lat + (p2.lat - p1.lat) * segmentProgress,
          altitude: p1.altitude + (p2.altitude - p1.altitude) * segmentProgress,
        };
      }

      accumulatedDistance += segmentDistance;
    }

    return routePoints[routePoints.length - 1];
  };

  // 初始化无人机图标
  const initializeDroneIcon = () => {
    if (!map || map.hasImage('drone-icon')) return;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // 绘制无人机图标（简单的四旋翼无人机）
        ctx.fillStyle = '#00ff88';
        ctx.beginPath();
        ctx.arc(16, 16, 8, 0, Math.PI * 2);
        ctx.fill();

        // 绘制螺旋桨
        ctx.strokeStyle = '#00ccff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(8, 16);
        ctx.lineTo(24, 16);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(16, 8);
        ctx.lineTo(16, 24);
        ctx.stroke();

        // 转换为 ImageData
        const imageData = ctx.getImageData(0, 0, 32, 32);
        map.addImage('drone-icon', imageData);
      }
    } catch (error) {
      console.error('Failed to create drone icon:', error);
    }
  };

  // 更新地图上的无人机标记
  const updateDroneMarker = (position: RoutePoint) => {
    if (!map) return;

    try {
      // 确保图标已注册
      initializeDroneIcon();

      // 获取或创建 source
      if (!droneSourceRef.current) {
        if (!map.getSource('drone-marker-source')) {
          map.addSource('drone-marker-source', {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [position.lng, position.lat],
              },
              properties: {
                altitude: Math.round(position.altitude),
              },
            },
          });
        }
        droneSourceRef.current = true;
      } else {
        // 更新现有 source
        const source = map.getSource('drone-marker-source') as any;
        if (source && typeof source.setData === 'function') {
          source.setData({
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [position.lng, position.lat],
            },
            properties: {
              altitude: Math.round(position.altitude),
            },
          });
        }
      }

      // 获取或创建 layer
      if (!droneLayerRef.current) {
        if (!map.getLayer('drone-marker-layer')) {
          map.addLayer({
            id: 'drone-marker-layer',
            type: 'symbol',
            source: 'drone-marker-source',
            layout: {
              'icon-image': 'drone-icon',
              'icon-size': 1.5,
              'icon-allow-overlap': true,
              'text-field': ['get', 'altitude'],
              'text-offset': [0, -2],
              'text-size': 12,
            },
            paint: {
              'text-color': '#00ff88',
            },
          } as any);
        }
        droneLayerRef.current = true;
      }
    } catch (error) {
      console.error('Failed to update drone marker:', error);
    }
  };

  // 飞行动画循环
  useEffect(() => {
    if (!isPlaying || routePoints.length < 2) return;

    const animate = () => {
      const now = Date.now();

      if (startTimeRef.current === 0) {
        startTimeRef.current = now;
        pausedTimeRef.current = 0;
      }

      // 计算飞行进度（基于时间和速度）
      const elapsed = (now - startTimeRef.current - pausedTimeRef.current) / 1000; // 秒
      const totalTime = (totalDistanceRef.current / 50) * (1 / speed); // 假设基础速度 50 km/h
      const newProgress = Math.min(elapsed / totalTime, 1);

      setProgress(newProgress);

      // 获取当前位置
      const position = getPositionAtProgress(newProgress);
      if (position) {
        setDronePosition(position);
        updateDroneMarker(position);

        // 更新飞行统计（修复 NaN 问题）
        const distance = newProgress * totalDistanceRef.current;
        const speed_kmh = elapsed > 0 ? (distance / elapsed) * 3.6 : 0;
        setFlightStats({
          distance: parseFloat(distance.toFixed(2)),
          altitude: parseFloat(position.altitude.toFixed(0)),
          speed: parseFloat(speed_kmh.toFixed(1)),
          time: Math.floor(elapsed),
        });
      }

      // 飞行完成
      if (newProgress >= 1) {
        setIsPlaying(false);
        startTimeRef.current = 0;
        pausedTimeRef.current = 0;
        onSimulationEnd?.();
      } else {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, speed, routePoints]);

  const handlePlay = () => {
    if (routePoints.length < 2) return;

    if (isPaused) {
      // 继续飞行
      setIsPaused(false);
      setIsPlaying(true);
    } else {
      // 开始新的飞行
      setIsPlaying(true);
      startTimeRef.current = 0;
      pausedTimeRef.current = 0;
      onSimulationStart?.();
    }
  };

  const handlePause = () => {
    if (!isPlaying) return;

    setIsPlaying(false);
    setIsPaused(true);
    // 记录暂停时间
    pausedTimeRef.current += Date.now() - (startTimeRef.current || Date.now());
  };

  const handleReset = () => {
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
    setDronePosition(null);
    startTimeRef.current = 0;
    pausedTimeRef.current = 0;
    setFlightStats({
      distance: 0,
      altitude: 0,
      speed: 0,
      time: 0,
    });

    // 清除地图上的无人机标记
    if (map) {
      try {
        if (map.getLayer('drone-marker-layer')) {
          map.removeLayer('drone-marker-layer');
        }
        if (map.getSource('drone-marker-source')) {
          map.removeSource('drone-marker-source');
        }
      } catch (error) {
        console.error('Failed to reset drone marker:', error);
      }
    }

    droneSourceRef.current = false;
    droneLayerRef.current = false;
  };

  const handleSpeedIncrease = () => {
    setSpeed((prev) => Math.min(prev + 0.5, 3));
  };

  const handleSpeedDecrease = () => {
    setSpeed((prev) => Math.max(prev - 0.5, 0.5));
  };

  if (routePoints.length < 2) {
    return null;
  }

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-slate-900/95 via-slate-900/95 to-slate-900/95 backdrop-blur-md border border-cyan-500/30 rounded-lg p-6 shadow-2xl max-w-md w-full mx-4">
      {/* 标题 */}
      <div className="mb-4">
        <h3 className="text-lg font-bold text-cyan-400 flex items-center gap-2">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
          无人机飞行模拟
        </h3>
      </div>

      {/* 飞行统计信息 */}
      <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
        <div className="bg-slate-800/50 rounded p-2 border border-green-500/20">
          <div className="text-green-400 text-xs opacity-75">高度</div>
          <div className="text-green-400 font-mono text-lg">
            {flightStats.altitude} m
          </div>
        </div>
        <div className="bg-slate-800/50 rounded p-2 border border-cyan-500/20">
          <div className="text-cyan-400 text-xs opacity-75">速度</div>
          <div className="text-cyan-400 font-mono text-lg">
            {flightStats.speed} km/h
          </div>
        </div>
        <div className="bg-slate-800/50 rounded p-2 border border-yellow-500/20">
          <div className="text-yellow-400 text-xs opacity-75">距离</div>
          <div className="text-yellow-400 font-mono text-lg">
            {flightStats.distance} km
          </div>
        </div>
        <div className="bg-slate-800/50 rounded p-2 border border-purple-500/20">
          <div className="text-purple-400 text-xs opacity-75">耗时</div>
          <div className="text-purple-400 font-mono text-lg">
            {flightStats.time} s
          </div>
        </div>
      </div>

      {/* 进度条 */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-gray-400 mb-2">
          <span>飞行进度</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-cyan-500/30">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-green-400 transition-all duration-100"
            style={{ width: `${progress * 100}%` }}
          ></div>
        </div>
      </div>

      {/* 控制按钮 */}
      <div className="flex gap-2 mb-4">
        <Button
          onClick={handlePlay}
          disabled={(isPlaying && !isPaused) || routePoints.length < 2}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white"
        >
          <Play size={16} className="mr-1" />
          {isPaused ? '继续' : '开始'}
        </Button>
        <Button
          onClick={handlePause}
          disabled={!isPlaying || isPaused}
          className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white"
        >
          <Pause size={16} className="mr-1" />
          暂停
        </Button>
        <Button
          onClick={handleReset}
          className="flex-1 bg-red-600 hover:bg-red-700 text-white"
        >
          <RotateCcw size={16} className="mr-1" />
          重置
        </Button>
      </div>

      {/* 速度调节 */}
      <div className="flex items-center gap-2">
        <Button
          onClick={handleSpeedDecrease}
          size="sm"
          className="bg-slate-700 hover:bg-slate-600"
        >
          <Minus size={14} />
        </Button>
        <div className="flex-1 text-center">
          <div className="text-xs text-gray-400">速度</div>
          <div className="text-cyan-400 font-mono">{speed.toFixed(1)}x</div>
        </div>
        <Button
          onClick={handleSpeedIncrease}
          size="sm"
          className="bg-slate-700 hover:bg-slate-600"
        >
          <Plus size={14} />
        </Button>
      </div>
    </div>
  );
}
