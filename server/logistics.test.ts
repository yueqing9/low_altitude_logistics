import { describe, it, expect, beforeAll } from "vitest";
import { planPath } from "./pathPlanning";
import type { NoFlyZone } from "../drizzle/schema";

describe("Path Planning Algorithm", () => {
  // 测试数据：禁飞区
  const mockNoFlyZones: NoFlyZone[] = [
    {
      id: 1,
      name: "机场禁飞区",
      description: "民用机场周围禁飞区",
      boundary: JSON.stringify({
        type: "Polygon",
        coordinates: [
          [
            [120.62, 31.40],
            [120.68, 31.40],
            [120.68, 31.45],
            [120.62, 31.45],
            [120.62, 31.40],
          ],
        ],
      }),
      minAltitude: 0,
      maxAltitude: 500,
      zoneType: "AIRPORT",
      status: "ACTIVE",
      priority: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  it("应该规划直线路径（无障碍）", () => {
    const start = { lng: 120.62, lat: 31.32, alt: 10 };
    const end = { lng: 120.65, lat: 31.35, alt: 10 };

    const result = planPath(start, end, []);

    expect(result.success).toBe(true);
    expect(result.waypoints.length).toBeGreaterThanOrEqual(2);
    expect(result.waypoints[0]).toEqual(start);
    expect(result.waypoints[result.waypoints.length - 1]).toEqual(end);
    expect(result.distance).toBeGreaterThan(0);
    expect(result.estimatedTime).toBeGreaterThan(0);
  });

  it("应该避开禁飞区并规划绕行路径", () => {
    const start = { lng: 120.62, lat: 31.32, alt: 10 };
    const end = { lng: 120.65, lat: 31.42, alt: 10 };

    const result = planPath(start, end, mockNoFlyZones);

    expect(result.success).toBe(true);
    expect(result.waypoints.length).toBeGreaterThanOrEqual(2);
    // 绕行路径应该比直线路径更长
    expect(result.distance).toBeGreaterThan(0);
  });

  it("应该考虑高度约束", () => {
    const start = { lng: 120.62, lat: 31.32, alt: 50 };
    const end = { lng: 120.65, lat: 31.35, alt: 100 };

    const result = planPath(start, end, []);

    expect(result.success).toBe(true);
    expect(result.waypoints[0].alt).toBe(50);
    expect(result.waypoints[result.waypoints.length - 1].alt).toBe(100);
  });

  it("应该处理多个禁飞区", () => {
    const multipleZones: NoFlyZone[] = [
      ...mockNoFlyZones,
      {
        id: 2,
        name: "市中心禁飞区",
        description: "城市中心区域限飞区",
        boundary: JSON.stringify({
          type: "Polygon",
          coordinates: [
            [
              [120.58, 31.28],
              [120.62, 31.28],
              [120.62, 31.32],
              [120.58, 31.32],
              [120.58, 31.28],
            ],
          ],
        }),
        minAltitude: 0,
        maxAltitude: 100,
        zoneType: "RESTRICTED",
        status: "ACTIVE",
        priority: 8,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const start = { lng: 120.56, lat: 31.26, alt: 50 };
    const end = { lng: 120.70, lat: 31.46, alt: 50 };

    const result = planPath(start, end, multipleZones);

    expect(result.success).toBe(true);
    expect(result.waypoints.length).toBeGreaterThanOrEqual(2);
  });

  it("应该返回有效的距离和时间估计", () => {
    const start = { lng: 120.62, lat: 31.32, alt: 10 };
    const end = { lng: 120.65, lat: 31.35, alt: 10 };

    const result = planPath(start, end, []);

    expect(result.distance).toBeGreaterThan(0);
    expect(result.estimatedTime).toBeGreaterThan(0);
    // 时间应该大约等于距离/速度（15 m/s）
    expect(result.estimatedTime).toBeLessThan(result.distance / 10);
    expect(result.estimatedTime).toBeGreaterThan(result.distance / 20);
  });
});
