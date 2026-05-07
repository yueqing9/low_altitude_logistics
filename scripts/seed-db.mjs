/**
 * 数据库初始化脚本
 * 导入苏州试点的示例数据：起降点、禁飞区等
 */

import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);

try {
  console.log("[Seed] Starting database initialization...");

  // 1. 插入起降点数据
  console.log("[Seed] Inserting UAV sites...");

  const uavSites = [
    {
      name: "苏州工业园区起降点",
      description: "位于苏州工业园区的主要起降点",
      location: JSON.stringify({
        type: "Point",
        coordinates: [120.62, 31.32],
      }),
      altitude: 5,
      status: "ACTIVE",
      capacity: 10,
    },
    {
      name: "苏州古城区起降点",
      description: "位于苏州古城区的起降点",
      location: JSON.stringify({
        type: "Point",
        coordinates: [120.59, 31.30],
      }),
      altitude: 3,
      status: "ACTIVE",
      capacity: 5,
    },
    {
      name: "苏州高新区起降点",
      description: "位于苏州高新区的起降点",
      location: JSON.stringify({
        type: "Point",
        coordinates: [120.65, 31.35],
      }),
      altitude: 8,
      status: "ACTIVE",
      capacity: 8,
    },
  ];

  for (const site of uavSites) {
    await connection.execute(
      `INSERT INTO uav_sites (name, description, location, altitude, status, capacity, current_uav_count)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        site.name,
        site.description,
        site.location,
        site.altitude,
        site.status,
        site.capacity,
        0,
      ]
    );
  }

  console.log(`[Seed] Inserted ${uavSites.length} UAV sites`);

  // 2. 插入禁飞区数据
  console.log("[Seed] Inserting no-fly zones...");

  const noFlyZones = [
    {
      name: "苏州硕放机场禁飞区",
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
      min_altitude: 0,
      max_altitude: 500,
      zone_type: "AIRPORT",
      status: "ACTIVE",
      priority: 10,
    },
    {
      name: "苏州市中心禁飞区",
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
      min_altitude: 0,
      max_altitude: 100,
      zone_type: "RESTRICTED",
      status: "ACTIVE",
      priority: 8,
    },
    {
      name: "苏州工业园区临时禁飞区",
      description: "工业园区临时禁飞区",
      boundary: JSON.stringify({
        type: "Polygon",
        coordinates: [
          [
            [120.63, 31.31],
            [120.65, 31.31],
            [120.65, 31.33],
            [120.63, 31.33],
            [120.63, 31.31],
          ],
        ],
      }),
      min_altitude: 50,
      max_altitude: 200,
      zone_type: "TEMPORARY",
      status: "ACTIVE",
      priority: 5,
    },
  ];

  for (const zone of noFlyZones) {
    await connection.execute(
      `INSERT INTO no_fly_zones (name, description, boundary, min_altitude, max_altitude, zone_type, status, priority)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        zone.name,
        zone.description,
        zone.boundary,
        zone.min_altitude,
        zone.max_altitude,
        zone.zone_type,
        zone.status,
        zone.priority,
      ]
    );
  }

  console.log(`[Seed] Inserted ${noFlyZones.length} no-fly zones`);

  // 3. 插入示例物流任务
  console.log("[Seed] Inserting sample logistics tasks...");

  const tasks = [
    {
      task_id: "task_demo_001",
      name: "工业园区到古城区快递配送",
      description: "从苏州工业园区配送包裹到古城区",
      start_point: JSON.stringify({
        type: "Point",
        coordinates: [120.62, 31.32],
      }),
      start_altitude: 5,
      end_point: JSON.stringify({
        type: "Point",
        coordinates: [120.59, 31.30],
      }),
      end_altitude: 3,
      status: "PENDING",
      cargo_weight: 2.5,
      priority: 7,
    },
    {
      task_id: "task_demo_002",
      name: "高新区到工业园区物资运输",
      description: "从苏州高新区运输物资到工业园区",
      start_point: JSON.stringify({
        type: "Point",
        coordinates: [120.65, 31.35],
      }),
      start_altitude: 8,
      end_point: JSON.stringify({
        type: "Point",
        coordinates: [120.62, 31.32],
      }),
      end_altitude: 5,
      status: "PENDING",
      cargo_weight: 5.0,
      priority: 5,
    },
  ];

  for (const task of tasks) {
    await connection.execute(
      `INSERT INTO logistics_tasks (task_id, name, description, start_point, start_altitude, end_point, end_altitude, status, cargo_weight, priority)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        task.task_id,
        task.name,
        task.description,
        task.start_point,
        task.start_altitude,
        task.end_point,
        task.end_altitude,
        task.status,
        task.cargo_weight,
        task.priority,
      ]
    );
  }

  console.log(`[Seed] Inserted ${tasks.length} sample tasks`);

  console.log("[Seed] Database initialization completed successfully!");
} catch (error) {
  console.error("[Seed] Error during database initialization:", error);
  process.exit(1);
} finally {
  await connection.end();
}
