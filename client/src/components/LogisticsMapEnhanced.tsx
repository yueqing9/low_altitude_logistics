import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { trpc } from "@/lib/trpc";
import type { Point3D } from "../../../server/pathPlanning";

interface LogisticsMapEnhancedProps {
  selectedTask?: {
    startCoords: Point3D;
    endCoords: Point3D;
    waypoints?: Point3D[];
  } | null;
}

export function LogisticsMapEnhanced({ selectedTask }: LogisticsMapEnhancedProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  // 获取禁飞区和起降点数据
  const noFlyZonesQuery = trpc.logistics.getNoFlyZones.useQuery();
  const uavSitesQuery = trpc.logistics.getUavSites.useQuery();

  useEffect(() => {
    if (!mapContainer.current) return;

    // 初始化地图（使用 OpenStreetMap 作为备选）
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
      center: [120.62, 31.32],
      zoom: 12,
      pitch: 45,
      bearing: 0,
    });

    map.current.on("load", () => {
      setIsMapReady(true);
    });

    return () => {
      map.current?.remove();
    };
  }, []);

  // 添加禁飞区图层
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
          const boundary = typeof zone.boundary === 'string' ? JSON.parse(zone.boundary) : zone.boundary;
          return {
            type: "Feature" as const,
            geometry: boundary,
            properties: {
              id: zone.id,
              name: zone.name,
              minAltitude: zone.minAltitude,
              maxAltitude: zone.maxAltitude,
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

    // 添加禁飞区填充图层（半透明红色）
    map.current.addLayer({
      id: "no-fly-zones-layer",
      type: "fill",
      source: "no-fly-zones-source",
      paint: {
        "fill-color": "#ff0055",
        "fill-opacity": 0.3,
      },
    });

    // 添加禁飞区边界图层（发光效果）
    map.current.addLayer({
      id: "no-fly-zones-outline",
      type: "line",
      source: "no-fly-zones-source",
      paint: {
        "line-color": "#ff0055",
        "line-width": 2,
        "line-opacity": 0.8,
      },
    });
  }, [isMapReady, noFlyZonesQuery.data]);

  // 添加起降点图层
  useEffect(() => {
    if (!isMapReady || !map.current || !uavSitesQuery.data) return;

    // 移除旧的起降点图层
    if (map.current.getSource("uav-sites-source")) {
      map.current.removeLayer("uav-sites-layer");
      map.current.removeSource("uav-sites-source");
    }

    // 创建起降点 GeoJSON
    const features = uavSitesQuery.data
      .map((site) => {
        try {
          const coords = typeof site.location === 'string' ? JSON.parse(site.location) : site.location;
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

    map.current.addLayer({
      id: "uav-sites-layer",
      type: "circle",
      source: "uav-sites-source",
      paint: {
        "circle-radius": 8,
        "circle-color": "#00ccff",
        "circle-opacity": 0.9,
        "circle-stroke-width": 2,
        "circle-stroke-color": "#ffffff",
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
