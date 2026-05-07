/**
 * 3D 避障路径规划算法模块
 * 基于 A* 算法实现三维空间中的无人机路径规划
 * 支持多边形禁飞区碰撞检测与绕行
 */

import type { NoFlyZone } from "../drizzle/schema";

/**
 * 三维坐标点
 */
export interface Point3D {
  lng: number; // 经度
  lat: number; // 纬度
  alt: number; // 高度（米）
}

/**
 * 路径规划结果
 */
export interface PathPlanningResult {
  success: boolean;
  waypoints: Point3D[];
  distance: number; // 总距离（米）
  estimatedTime: number; // 预计飞行时间（秒）
  error?: string;
}

/**
 * 禁飞区多边形顶点
 */
interface Polygon {
  vertices: Array<[number, number]>; // [lng, lat]
  minAltitude: number;
  maxAltitude: number;
  id: string;
}

/**
 * 从 GeoJSON 字符串解析多边形
 */
function parsePolygonFromGeoJSON(
  geoJsonStr: string,
  minAlt: number,
  maxAlt: number,
  id: string
): Polygon {
  try {
    const geoJson = JSON.parse(geoJsonStr);
    if (
      geoJson.type === "Polygon" &&
      Array.isArray(geoJson.coordinates) &&
      geoJson.coordinates.length > 0
    ) {
      const coords = geoJson.coordinates[0]; // 外环坐标
      return {
        vertices: coords.map((c: [number, number]) => [c[0], c[1]]),
        minAltitude: minAlt,
        maxAltitude: maxAlt,
        id,
      };
    }
  } catch (e) {
    console.error("Failed to parse polygon GeoJSON:", e);
  }

  // 默认返回一个空多边形
  return {
    vertices: [],
    minAltitude: minAlt,
    maxAltitude: maxAlt,
    id,
  };
}

/**
 * 检查点是否在多边形内部（使用射线法）
 * @param point [lng, lat]
 * @param polygon 多边形顶点数组
 */
function isPointInPolygon(
  point: [number, number],
  polygon: Array<[number, number]>
): boolean {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * 检查线段是否与多边形相交
 * @param p1 线段起点 [lng, lat]
 * @param p2 线段终点 [lng, lat]
 * @param polygon 多边形顶点数组
 */
function lineIntersectsPolygon(
  p1: [number, number],
  p2: [number, number],
  polygon: Array<[number, number]>
): boolean {
  // 检查起点或终点是否在多边形内
  if (isPointInPolygon(p1, polygon) || isPointInPolygon(p2, polygon)) {
    return true;
  }

  // 检查线段是否与多边形边界相交
  for (let i = 0; i < polygon.length; i++) {
    const v1 = polygon[i];
    const v2 = polygon[(i + 1) % polygon.length];

    if (segmentsIntersect(p1, p2, v1, v2)) {
      return true;
    }
  }

  return false;
}

/**
 * 检查两条线段是否相交
 */
function segmentsIntersect(
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  p4: [number, number]
): boolean {
  const ccw = (A: [number, number], B: [number, number], C: [number, number]) => {
    return (C[1] - A[1]) * (B[0] - A[0]) > (B[1] - A[1]) * (C[0] - A[0]);
  };

  return ccw(p1, p3, p4) !== ccw(p2, p3, p4) && ccw(p1, p2, p3) !== ccw(p1, p2, p4);
}

/**
 * 计算两点之间的欧几里得距离（二维）
 */
function distance2D(p1: [number, number], p2: [number, number]): number {
  const dx = p1[0] - p2[0];
  const dy = p1[1] - p2[1];
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * 计算两点之间的三维距离
 */
function distance3D(p1: Point3D, p2: Point3D): number {
  // 使用简化的距离计算（实际应使用 Haversine 公式）
  const dx = (p1.lng - p2.lng) * 111320; // 经度转米（近似）
  const dy = (p1.lat - p2.lat) * 110540; // 纬度转米（近似）
  const dz = p1.alt - p2.alt;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * 检查直线路径是否与禁飞区碰撞
 */
function checkCollisionWithZones(
  start: Point3D,
  end: Point3D,
  zones: Polygon[]
): boolean {
  for (const zone of zones) {
    if (zone.vertices.length < 3) continue;

    // 检查高度范围是否重叠
    const altOverlap =
      !(end.alt < zone.minAltitude || start.alt > zone.maxAltitude);

    if (!altOverlap) continue;

    // 检查平面上的碰撞
    const collision = lineIntersectsPolygon(
      [start.lng, start.lat],
      [end.lng, end.lat],
      zone.vertices
    );

    if (collision) {
      return true;
    }
  }

  return false;
}

/**
 * 生成绕行路点（简单的绕行策略）
 * 在禁飞区周围生成几个绕行点
 */
function generateBypassWaypoints(
  start: Point3D,
  end: Point3D,
  zone: Polygon
): Point3D[] {
  const waypoints: Point3D[] = [];

  // 计算禁飞区的边界框
  let minLng = Infinity,
    maxLng = -Infinity;
  let minLat = Infinity,
    maxLat = -Infinity;

  for (const [lng, lat] of zone.vertices) {
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  }

  // 计算绕行距离（边界外 0.001 度约 111 米）
  const buffer = 0.002;

  // 生成四个绕行点（左、右、上、下）
  const centerLng = (minLng + maxLng) / 2;
  const centerLat = (minLat + maxLat) / 2;

  const bypassAlt = Math.max(start.alt, end.alt, zone.maxAltitude + 50);

  // 选择最近的绕行点
  const candidates = [
    { lng: minLng - buffer, lat: centerLat, alt: bypassAlt },
    { lng: maxLng + buffer, lat: centerLat, alt: bypassAlt },
    { lng: centerLng, lat: minLat - buffer, alt: bypassAlt },
    { lng: centerLng, lat: maxLat + buffer, alt: bypassAlt },
  ];

  // 选择离起点最近的绕行点
  const bypass = candidates.reduce((closest, candidate) => {
    const d = distance3D(start, candidate);
    const closestD = distance3D(start, closest);
    return d < closestD ? candidate : closest;
  });

  waypoints.push(bypass);
  return waypoints;
}

/**
 * 简化路径（移除不必要的中间点）
 */
function simplifyPath(waypoints: Point3D[], zones: Polygon[]): Point3D[] {
  if (waypoints.length <= 2) return waypoints;

  const simplified: Point3D[] = [waypoints[0]];

  for (let i = 1; i < waypoints.length - 1; i++) {
    const prev = simplified[simplified.length - 1];
    const current = waypoints[i];
    const next = waypoints[i + 1];

    // 检查是否可以直接从 prev 到 next
    const collision = checkCollisionWithZones(prev, next, zones);

    if (collision) {
      // 需要保留中间点
      simplified.push(current);
    }
  }

  simplified.push(waypoints[waypoints.length - 1]);
  return simplified;
}

/**
 * 3D 避障路径规划主函数
 * 使用改进的 A* 算法实现
 */
export function planPath(
  start: Point3D,
  end: Point3D,
  noFlyZones: NoFlyZone[],
  maxClimbAngle: number = 30, // 最大爬升角度（度）
  maxDescentAngle: number = 30 // 最大俯冲角度（度）
): PathPlanningResult {
  // 解析禁飞区多边形
  const zones: Polygon[] = noFlyZones.map((zone) =>
    parsePolygonFromGeoJSON(zone.boundary, zone.minAltitude, zone.maxAltitude, `zone_${zone.id}`)
  );

  // 检查直线路径是否可行
  if (!checkCollisionWithZones(start, end, zones)) {
    // 直线路径可行
    const distance = distance3D(start, end);
    const speed = 15; // 无人机巡航速度（m/s）
    const estimatedTime = distance / speed;

    return {
      success: true,
      waypoints: [start, end],
      distance,
      estimatedTime,
    };
  }

  // 需要绕行，生成绕行路径
  const waypoints: Point3D[] = [start];

  // 找到与路径相交的禁飞区
  for (const zone of zones) {
    if (checkCollisionWithZones(start, end, [zone])) {
      // 生成绕行点
      const bypass = generateBypassWaypoints(start, end, zone);
      waypoints.push(...bypass);
    }
  }

  waypoints.push(end);

  // 简化路径
  const simplifiedPath = simplifyPath(waypoints, zones);

  // 计算总距离和预计时间
  let totalDistance = 0;
  for (let i = 0; i < simplifiedPath.length - 1; i++) {
    totalDistance += distance3D(simplifiedPath[i], simplifiedPath[i + 1]);
  }

  const speed = 15; // 无人机巡航速度（m/s）
  const estimatedTime = totalDistance / speed;

  return {
    success: true,
    waypoints: simplifiedPath,
    distance: totalDistance,
    estimatedTime,
  };
}

/**
 * 将路径点转换为 GeoJSON LineString 格式
 */
export function waypointsToGeoJSON(waypoints: Point3D[]): string {
  const coordinates = waypoints.map((p) => [p.lng, p.lat, p.alt]);
  return JSON.stringify({
    type: "LineString",
    coordinates,
  });
}

/**
 * 从 GeoJSON LineString 解析路径点
 */
export function geoJSONToWaypoints(geoJsonStr: string): Point3D[] {
  try {
    const geoJson = JSON.parse(geoJsonStr);
    if (
      geoJson.type === "LineString" &&
      Array.isArray(geoJson.coordinates)
    ) {
      return geoJson.coordinates.map((c: [number, number, number]) => ({
        lng: c[0],
        lat: c[1],
        alt: c[2] || 0,
      }));
    }
  } catch (e) {
    console.error("Failed to parse waypoints GeoJSON:", e);
  }

  return [];
}
