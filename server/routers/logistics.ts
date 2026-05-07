/**
 * 物流业务路由模块
 * 处理任务管理、路径规划等核心业务逻辑
 */

import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import {
  getAllLogisticsTasks,
  getLogisticsTaskById,
  getAllUavSites,
  getAllNoFlyZones,
  createLogisticsTask,
  updateLogisticsTaskStatus,
  updateLogisticsTaskRoute,
} from "../db";
import { planPath, waypointsToGeoJSON, geoJSONToWaypoints } from "../pathPlanning";
import { nanoid } from "nanoid";

/**
 * 验证 GeoJSON Point 格式
 */
const GeoJSONPointSchema = z.object({
  type: z.literal("Point"),
  coordinates: z.tuple([z.number(), z.number(), z.number().optional()]),
});

/**
 * 路径规划请求 Schema
 */
const PlanRouteRequestSchema = z.object({
  startPoint: GeoJSONPointSchema,
  endPoint: GeoJSONPointSchema,
  startAltitude: z.number().default(0),
  endAltitude: z.number().default(0),
  cargoWeight: z.number().optional(),
  priority: z.number().min(1).max(10).default(5),
});

/**
 * 任务创建请求 Schema
 */
const CreateTaskRequestSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  startPoint: GeoJSONPointSchema,
  endPoint: GeoJSONPointSchema,
  startAltitude: z.number().default(0),
  endAltitude: z.number().default(0),
  cargoWeight: z.number().optional(),
  priority: z.number().min(1).max(10).default(5),
});

export const logisticsRouter = router({
  /**
   * 获取所有物流任务
   */
  getTasks: publicProcedure.query(async () => {
    const tasks = await getAllLogisticsTasks();
    return tasks.map((task) => ({
      ...task,
      // 解析 GeoJSON 坐标
      startCoords: tryParseGeoJSON(task.startPoint),
      endCoords: tryParseGeoJSON(task.endPoint),
      plannedWaypoints: task.plannedRoute
        ? geoJSONToWaypoints(task.plannedRoute)
        : [],
    }));
  }),

  /**
   * 获取单个任务详情
   */
  getTask: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const task = await getLogisticsTaskById(input.id);
      if (!task) return null;

      return {
        ...task,
        startCoords: tryParseGeoJSON(task.startPoint),
        endCoords: tryParseGeoJSON(task.endPoint),
        plannedWaypoints: task.plannedRoute
          ? geoJSONToWaypoints(task.plannedRoute)
          : [],
      };
    }),

  /**
   * 创建新任务
   */
  createTask: publicProcedure
    .input(CreateTaskRequestSchema)
    .mutation(async ({ input }) => {
      const taskId = `task_${nanoid(12)}`;

      const result = await createLogisticsTask({
        taskId,
        name: input.name,
        description: input.description,
        startPoint: JSON.stringify({
          type: "Point",
          coordinates: input.startPoint.coordinates,
        }),
        startAltitude: input.startAltitude,
        endPoint: JSON.stringify({
          type: "Point",
          coordinates: input.endPoint.coordinates,
        }),
        endAltitude: input.endAltitude,
        cargoWeight: input.cargoWeight ? String(input.cargoWeight) : null,
        priority: input.priority,
        status: "PENDING",
      });

      return {
        success: !!result,
        taskId,
      };
    }),

  /**
   * 规划路径
   */
  planRoute: publicProcedure
    .input(PlanRouteRequestSchema)
    .mutation(async ({ input }) => {
      try {
        // 获取活跃的禁飞区
        const noFlyZones = await getAllNoFlyZones();

        // 构建起点和终点
        const start = {
          lng: input.startPoint.coordinates[0],
          lat: input.startPoint.coordinates[1],
          alt: input.startAltitude,
        };

        const end = {
          lng: input.endPoint.coordinates[0],
          lat: input.endPoint.coordinates[1],
          alt: input.endAltitude,
        };

        // 执行路径规划
        const result = planPath(start, end, noFlyZones);

        if (!result.success) {
          return {
            success: false,
            error: result.error || "路径规划失败",
          };
        }

        // 将路径转换为 GeoJSON 格式
        const routeGeoJSON = waypointsToGeoJSON(result.waypoints);

        return {
          success: true,
          waypoints: result.waypoints,
          route: routeGeoJSON,
          distance: result.distance,
          estimatedTime: result.estimatedTime,
        };
      } catch (error) {
        console.error("[Logistics] Path planning error:", error);
        return {
          success: false,
          error: "路径规划异常",
        };
      }
    }),

  /**
   * 获取所有起降点
   */
  getUavSites: publicProcedure.query(async () => {
    const sites = await getAllUavSites();
    return sites.map((site) => ({
      ...site,
      coords: tryParseGeoJSON(site.location),
    }));
  }),

  /**
   * 获取所有禁飞区
   */
  getNoFlyZones: publicProcedure.query(async () => {
    const zones = await getAllNoFlyZones();
    return zones.map((zone) => ({
      ...zone,
      boundary: tryParseGeoJSON(zone.boundary),
    }));
  }),

  /**
   * 获取统计数据
   */
  getStats: publicProcedure.query(async () => {
    const tasks = await getAllLogisticsTasks();
    const sites = await getAllUavSites();
    const zones = await getAllNoFlyZones();

    const activeTasks = tasks.filter((t) => t.status === "IN_PROGRESS").length;
    const completedTasks = tasks.filter((t) => t.status === "COMPLETED").length;

    return {
      activeTasks,
      completedTasks,
      totalTasks: tasks.length,
      uavSites: sites.length,
      noFlyZones: zones.length,
    };
  }),

  /**
   * 更新任务状态
   */
  updateTaskStatus: publicProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "FAILED"]),
      })
    )
    .mutation(async ({ input }) => {
      const success = await updateLogisticsTaskStatus(input.id, input.status);
      return { success };
    }),

  /**
   * 保存规划路径到任务
   */
  saveTaskRoute: publicProcedure
    .input(
      z.object({
        taskId: z.number(),
        route: z.string(), // GeoJSON LineString
      })
    )
    .mutation(async ({ input }) => {
      const success = await updateLogisticsTaskRoute(input.taskId, input.route);
      return { success };
    }),
});

/**
 * 尝试解析 GeoJSON 坐标
 */
function tryParseGeoJSON(geoJsonStr: string) {
  try {
    const parsed = JSON.parse(geoJsonStr);
    if (parsed.type === "Point" && Array.isArray(parsed.coordinates)) {
      return {
        lng: parsed.coordinates[0],
        lat: parsed.coordinates[1],
        alt: parsed.coordinates[2] || 0,
      };
    }
  } catch (e) {
    // 忽略解析错误
  }
  return null;
}
