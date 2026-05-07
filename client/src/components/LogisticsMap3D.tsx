import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { trpc } from "@/lib/trpc";
import type { Point3D } from "../../../server/pathPlanning";

interface LogisticsMap3DProps {
  selectedTask?: {
    startCoords: Point3D;
    endCoords: Point3D;
    waypoints?: Point3D[];
  } | null;
  onMapReady?: (map: maplibregl.Map) => void;
}

export function LogisticsMap3D({ selectedTask, onMapReady }: LogisticsMap3DProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const animationRef = useRef<number | null>(null);
  const opacityRef = useRef(0.3);

  // 获取禁飞区和起降点数据
  const noFlyZonesQuery = trpc.logistics.getNoFlyZones.useQuery();
  const uavSitesQuery = trpc.logistics.getUavSites.useQuery();

  useEffect(() => {
    if (!mapContainer.current) return;

    // 初始化地图
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://api.mapbox.com/styles/v1/mapbox/dark-v11/static",
      center: [120.62, 31.32],
      zoom: 12,
      pitch: 45,
      bearing: 0,
    });

    // 地图加载完成后调用回调
    map.current.on('load', () => {
      if (onMapReady && map.current) {
        onMapReady(map.current);
      }
    });

    map.current.on("load", () => {
      setIsMapReady(true);
    });

    return () => {
      map.current?.remove();
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // 禁飞区呼吸灯动画
  useEffect(() => {
    if (!isMapReady || !map.current) return;
    
    // 检查地图是否完全加载
    if (!map.current.isStyleLoaded()) return;

    let frameCount = 0;
    const maxFrames = 6000; // 最多运行 100 秒 (60fps)
    let isRunning = true;

    const animate = () => {
      if (!isRunning || frameCount > maxFrames) {
        isRunning = false;
        return;
      }
      
      frameCount++;
        // 呼吸灯效果：0.2 ~ 0.6 之间循环
      opacityRef.current += 0.01;
      if (opacityRef.current > 0.6) {
        opacityRef.current = 0.2;
      }

      // 更新禁飞区图层的透明度
      try {
        if (map.current && map.current.getLayer("no-fly-zones-layer")) {
          map.current.setPaintProperty(
            "no-fly-zones-layer",
            "fill-extrusion-opacity",
            opacityRef.current
          );
        }

        // 更新边界的发光强度
        if (map.current && map.current.getLayer("no-fly-zones-outline")) {
          map.current.setPaintProperty(
            "no-fly-zones-outline",
            "line-opacity",
            0.5 + Math.sin(opacityRef.current * Math.PI) * 0.3
          );
        }
      } catch (error) {
        // 忽略图层不存在的错误
        console.debug('[Animation Error]', error);
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      isRunning = false;
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isMapReady, map]);

  // 添加禁飞区图层（3D 棱柱效果）
  useEffect(() => {
    if (!isMapReady || !map.current || !noFlyZonesQuery.data) return;

    // 移除旧的禁飞区图层
    if (map.current.getSource("no-fly-zones-source")) {
      map.current.removeLayer("no-fly-zones-layer");
      map.current.removeLayer("no-fly-zones-outline");
      map.current.removeSource("no-fly-zones-source");
    }

    // 创建禁飞区 GeoJSON
    const features = noFlyZonesQuery.data
      .map((zone) => {
        try {
          const boundary = typeof zone.boundary === "string" ? JSON.parse(zone.boundary) : zone.boundary;
          return {
            type: "Feature" as const,
            geometry: boundary,
            properties: {
              id: zone.id,
              name: zone.name,
              minAltitude: zone.minAltitude,
              maxAltitude: zone.maxAltitude,
              height: (zone.maxAltitude - zone.minAltitude) * 10, // 放大高度用于 3D 效果
            },
          };
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);

    const geoJSON = {
      type: "FeatureCollection" as const,
      features: features as any[],
    };

    map.current.addSource("no-fly-zones-source", {
      type: "geojson",
      data: geoJSON,
    });

    // 添加 3D 棱柱图层（fill-extrusion）
    map.current.addLayer({
      id: "no-fly-zones-layer",
      type: "fill-extrusion",
      source: "no-fly-zones-source",
      paint: {
        "fill-extrusion-color": "#ff0055",
        "fill-extrusion-height": ["get", "height"],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": 0.4,
      },
    });

    // 添加禁飞区边界线（发光效果）
    map.current.addLayer({
      id: "no-fly-zones-outline",
      type: "line",
      source: "no-fly-zones-source",
      paint: {
        "line-color": "#ff0055",
        "line-width": 3,
        "line-opacity": 0.8,
        "line-blur": 2,
      },
    });
  }, [isMapReady, noFlyZonesQuery.data]);

  // 添加起降点图层
  useEffect(() => {
    if (!isMapReady || !map.current || !uavSitesQuery.data) return;

    // 移除旧的起降点图层
    if (map.current.getSource("uav-sites-source")) {
      map.current.removeLayer("uav-sites-layer");
      map.current.removeLayer("uav-sites-labels");
      map.current.removeSource("uav-sites-source");
    }

    // 创建起降点 GeoJSON
    const features = uavSitesQuery.data
      .map((site) => {
        try {
          const coords = typeof site.location === "string" ? JSON.parse(site.location) : site.location;
          return {
            type: "Feature" as const,
            geometry: coords,
            properties: {
              id: site.id,
              name: site.name,
              altitude: site.altitude,
            },
          };
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);

    const geoJSON = {
      type: "FeatureCollection" as const,
      features: features as any[],
    };

    map.current.addSource("uav-sites-source", {
      type: "geojson",
      data: geoJSON,
    });

    // 添加起降点圆形标记
    map.current.addLayer({
      id: "uav-sites-layer",
      type: "circle",
      source: "uav-sites-source",
      paint: {
        "circle-radius": 10,
        "circle-color": "#00ccff",
        "circle-opacity": 0.9,
        "circle-stroke-width": 3,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-opacity": 0.8,
      },
    });

    // 添加起降点标签
    map.current.addLayer({
      id: "uav-sites-labels",
      type: "symbol",
      source: "uav-sites-source",
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"],
        "text-offset": [0, 1.5],
        "text-size": 12,
        "text-anchor": "top",
      },
      paint: {
        "text-color": "#00ccff",
        "text-halo-color": "#000000",
        "text-halo-width": 1,
      },
    });
  }, [isMapReady, uavSitesQuery.data]);

  // 添加规划路径
  useEffect(() => {
    if (!isMapReady || !map.current || !selectedTask) return;

    // 移除旧的路径线
    if (map.current.getSource("route-source")) {
      map.current.removeLayer("route-line");
      map.current.removeLayer("route-waypoints");
      map.current.removeSource("route-source");
      map.current.removeSource("waypoints-source");
    }

    const waypoints = selectedTask.waypoints || [
      selectedTask.startCoords,
      selectedTask.endCoords,
    ];

    // 创建路线 GeoJSON
    const routeGeoJSON = {
      type: "FeatureCollection" as const,
      features: [
        {
          type: "Feature" as const,
          geometry: {
            type: "LineString" as const,
            coordinates: waypoints.map((p) => [p.lng, p.lat]),
          },
          properties: {},
        },
      ],
    };

    map.current.addSource("route-source", {
      type: "geojson",
      data: routeGeoJSON,
    });

    // 添加流光线条
    map.current.addLayer({
      id: "route-line",
      type: "line",
      source: "route-source",
      paint: {
        "line-color": "#00ff88",
        "line-width": 4,
        "line-opacity": 0.9,
        "line-dasharray": [5, 5],
        "line-blur": 1,
      },
    });

    // 添加路点标记
    const waypointsGeoJSON = {
      type: "FeatureCollection" as const,
      features: waypoints.map((p, idx) => ({
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [p.lng, p.lat],
        },
        properties: {
          index: idx,
          altitude: p.alt,
        },
      })),
    };

    map.current.addSource("waypoints-source", {
      type: "geojson",
      data: waypointsGeoJSON,
    });

    map.current.addLayer({
      id: "route-waypoints",
      type: "circle",
      source: "waypoints-source",
      paint: {
        "circle-radius": 6,
        "circle-color": ["case", ["==", ["get", "index"], 0], "#00ff88", "#00ccff"],
        "circle-opacity": 0.8,
        "circle-stroke-width": 2,
        "circle-stroke-color": "#ffffff",
      },
    });

    // 缩放到路线范围
    const bounds = waypoints.reduce(
      (acc, p) => {
        return {
          minLng: Math.min(acc.minLng, p.lng),
          maxLng: Math.max(acc.maxLng, p.lng),
          minLat: Math.min(acc.minLat, p.lat),
          maxLat: Math.max(acc.maxLat, p.lat),
        };
      },
      {
        minLng: Infinity,
        maxLng: -Infinity,
        minLat: Infinity,
        maxLat: -Infinity,
      }
    );

    map.current.fitBounds(
      [
        [bounds.minLng - 0.01, bounds.minLat - 0.01],
        [bounds.maxLng + 0.01, bounds.maxLat + 0.01],
      ],
      { padding: 50 }
    );
  }, [selectedTask, isMapReady]);

  return (
    <div
      ref={mapContainer}
      className="map-container"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
