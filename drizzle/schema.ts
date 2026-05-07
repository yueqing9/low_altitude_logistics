import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  index,
  float,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * 起降点（UAV Sites）表
 * 存储无人机的起降点位置与基本信息
 */
export const uavSites = mysqlTable(
  "uav_sites",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    // 使用 VARCHAR 存储地理坐标 GeoJSON（{"type":"Point","coordinates":[lng,lat]}）
    location: varchar("location", { length: 500 }).notNull(),
    // 起降点海拔高度（米）
    altitude: float("altitude").default(0).notNull(),
    // 起降点状态：ACTIVE / INACTIVE
    status: mysqlEnum("status", ["ACTIVE", "INACTIVE"]).default("ACTIVE").notNull(),
    // 最大容纳无人机数量
    capacity: int("capacity").default(5).notNull(),
    // 当前停靠无人机数量
    currentUavCount: int("current_uav_count").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    // 创建空间索引以加速地理查询
    index("idx_location").on(table.location),
  ]
);

export type UavSite = typeof uavSites.$inferSelect;
export type InsertUavSite = typeof uavSites.$inferInsert;

/**
 * 禁飞区（No-Fly Zones）表
 * 存储禁飞区的多边形边界与限高信息
 */
export const noFlyZones = mysqlTable(
  "no_fly_zones",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    // 禁飞区多边形边界（GeoJSON Polygon 格式）
    boundary: text("boundary").notNull(),
    // 禁飞区最低高度（米）
    minAltitude: float("min_altitude").default(0).notNull(),
    // 禁飞区最高高度（米）
    maxAltitude: float("max_altitude").notNull(),
    // 禁飞区类型：AIRPORT / RESTRICTED / TEMPORARY
    zoneType: mysqlEnum("zone_type", ["AIRPORT", "RESTRICTED", "TEMPORARY"]).notNull(),
    // 禁飞区状态：ACTIVE / INACTIVE
    status: mysqlEnum("status", ["ACTIVE", "INACTIVE"]).default("ACTIVE").notNull(),
    // 优先级（数值越高优先级越高）
    priority: int("priority").default(1).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    // 创建空间索引以加速多边形查询
    index("idx_boundary").on(table.boundary),
  ]
);

export type NoFlyZone = typeof noFlyZones.$inferSelect;
export type InsertNoFlyZone = typeof noFlyZones.$inferInsert;

/**
 * 物流任务（Logistics Tasks）表
 * 使用状态机管理任务生命周期
 */
export const logisticsTasks = mysqlTable(
  "logistics_tasks",
  {
    id: int("id").autoincrement().primaryKey(),
    taskId: varchar("task_id", { length: 64 }).notNull().unique(),
    // 任务名称
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    // 起点坐标（GeoJSON Point 格式）
    startPoint: varchar("start_point", { length: 500 }).notNull(),
    // 起点海拔高度（米）
    startAltitude: float("start_altitude").default(0).notNull(),
    // 终点坐标（GeoJSON Point 格式）
    endPoint: varchar("end_point", { length: 500 }).notNull(),
    // 终点海拔高度（米）
    endAltitude: float("end_altitude").default(0).notNull(),
    // 任务状态：PENDING / IN_PROGRESS / COMPLETED / FAILED
    status: mysqlEnum("status", [
      "PENDING",
      "IN_PROGRESS",
      "COMPLETED",
      "FAILED",
    ]).default("PENDING").notNull(),
    // 规划的路径（LineString 类型，存储为 GeoJSON）
    plannedRoute: text("planned_route"),
    // 实际飞行路径（LineString 类型，存储为 GeoJSON）
    actualRoute: text("actual_route"),
    // 预计飞行时间（秒）
    estimatedDuration: int("estimated_duration"),
    // 实际飞行时间（秒）
    actualDuration: int("actual_duration"),
    // 货物重量（千克）
    cargoWeight: decimal("cargo_weight", { precision: 10, scale: 2 }),
    // 优先级（1-10，10 为最高优先级）
    priority: int("priority").default(5).notNull(),
    // 分配的无人机 ID
    assignedUavId: varchar("assigned_uav_id", { length: 64 }),
    // 创建任务的用户 ID
    createdBy: int("created_by"),
    // 任务创建时间
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    // 任务更新时间
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    // 任务完成时间
    completedAt: timestamp("completedAt"),
  },
  (table) => [
    // 创建空间索引以加速起点、终点查询
    index("idx_start_point").on(table.startPoint),
    index("idx_end_point").on(table.endPoint),
    // 创建普通索引以加速状态查询
    index("idx_status").on(table.status),
    index("idx_task_id").on(table.taskId),
  ]
);

export type LogisticsTask = typeof logisticsTasks.$inferSelect;
export type InsertLogisticsTask = typeof logisticsTasks.$inferInsert;