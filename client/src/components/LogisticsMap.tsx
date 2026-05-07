import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Point3D } from "../../../server/pathPlanning";

interface LogisticsMapProps {
  onMapReady?: (map: maplibregl.Map) => void;
  selectedTask?: {
    startCoords: Point3D;
    endCoords: Point3D;
    waypoints?: Point3D[];
  } | null;
}

export function LogisticsMap({ onMapReady, selectedTask }: LogisticsMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  useEffect(() => {
    if (!mapContainer.current) return;

    // 初始化地图
    const tiandituUrl = "https://t{0-7}.tianditu.gov.cn/vec_w/wmts";
    const tk = "YOUR_TIANDITU_API_KEY"; // 预留 tk 变量

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          "tianditu-tiles": {
            type: "raster",
            tiles: [
              `${tiandituUrl}?SERVICE=WMTS&REQUEST=GetTile&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible_Level{z}&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${tk}`,
            ],
            tileSize: 256,
          },
        },
        layers: [
          {
            id: "tianditu-base",
            type: "raster",
            source: "tianditu-tiles",
            minzoom: 0,
            maxzoom: 18,
          },
        ],
      },
      center: [120.62, 31.32], // 苏州中心坐标
      zoom: 12,
      pitch: 45,
      bearing: 0,
    });

    map.current.on("load", () => {
      // 添加 3D 建筑图层
      addBuildingLayer();
      // 添加禁飞区图层
      addNoFlyZonesLayer();
      // 添加起降点图层
      addUavSitesLayer();

      setIsMapReady(true);
      onMapReady?.(map.current!);
    });

    return () => {
      map.current?.remove();
    };
  }, [onMapReady]);

  // 当选中任务时，添加路径规划线
  useEffect(() => {
    if (!isMapReady || !map.current || !selectedTask) return;

    // 移除旧的路径线
    if (map.current.getSource("route-source")) {
      map.current.removeLayer("route-line");
      map.current.removeSource("route-source");
    }

    // 添加起点和终点标记
    if (map.current.getSource("waypoints-source")) {
      map.current.removeLayer("waypoints-layer");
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
            coordinates: waypoints.map((p) => [p.lng, p.lat, p.alt]),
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
        "line-width": 3,
        "line-opacity": 0.8,
        "line-dasharray": [5, 5],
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
      id: "waypoints-layer",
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

/**
 * 添加 3D 建筑图层
 */
function addBuildingLayer() {
  const map = maplibregl.Map.prototype.constructor.prototype._map;
  // 这里可以添加 OSM 建筑数据
  // 由于 OSM 数据需要通过 Overpass API 获取，这里仅作示意
}

/**
 * 添加禁飞区图层
 */
function addNoFlyZonesLayer() {
  // 禁飞区数据应该从后端 API 获取
  // 这里仅作示意
}

/**
 * 添加起降点图层
 */
function addUavSitesLayer() {
  // 起降点数据应该从后端 API 获取
  // 这里仅作示意
}
