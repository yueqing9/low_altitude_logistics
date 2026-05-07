import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  logisticsTasks,
  InsertLogisticsTask,
  uavSites,
  InsertUavSite,
  noFlyZones,
  InsertNoFlyZone,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * 查询所有物流任务
 */
export async function getAllLogisticsTasks() {
  const db = await getDb();
  if (!db) return [];
  try {
    const result = await db.select().from(logisticsTasks);
    return result;
  } catch (error) {
    console.error("[Database] Failed to get logistics tasks:", error);
    return [];
  }
}

/**
 * 根据 ID 查询物流任务
 */
export async function getLogisticsTaskById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  try {
    const result = await db.select().from(logisticsTasks).where(eq(logisticsTasks.id, id)).limit(1);
    return result.length > 0 ? result[0] : undefined;
  } catch (error) {
    console.error("[Database] Failed to get logistics task:", error);
    return undefined;
  }
}

/**
 * 查询所有起降点
 */
export async function getAllUavSites() {
  const db = await getDb();
  if (!db) return [];
  try {
    const result = await db.select().from(uavSites);
    return result;
  } catch (error) {
    console.error("[Database] Failed to get UAV sites:", error);
    return [];
  }
}

/**
 * 查询所有禁飞区
 */
export async function getAllNoFlyZones() {
  const db = await getDb();
  if (!db) return [];
  try {
    const result = await db.select().from(noFlyZones).where(eq(noFlyZones.status, "ACTIVE"));
    return result;
  } catch (error) {
    console.error("[Database] Failed to get no-fly zones:", error);
    return [];
  }
}

/**
 * 创建物流任务
 */
export async function createLogisticsTask(data: InsertLogisticsTask) {
  const db = await getDb();
  if (!db) return undefined;
  try {
    const result = await db.insert(logisticsTasks).values(data);
    return result;
  } catch (error) {
    console.error("[Database] Failed to create logistics task:", error);
    return undefined;
  }
}

/**
 * 更新物流任务状态
 */
export async function updateLogisticsTaskStatus(
  id: number,
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "FAILED"
) {
  const db = await getDb();
  if (!db) return false;
  try {
    await db
      .update(logisticsTasks)
      .set({ status, updatedAt: new Date() })
      .where(eq(logisticsTasks.id, id));
    return true;
  } catch (error) {
    console.error("[Database] Failed to update logistics task status:", error);
    return false;
  }
}

/**
 * 更新物流任务的规划路径
 */
export async function updateLogisticsTaskRoute(
  id: number,
  plannedRoute: string
) {
  const db = await getDb();
  if (!db) return false;
  try {
    await db
      .update(logisticsTasks)
      .set({ plannedRoute, updatedAt: new Date() })
      .where(eq(logisticsTasks.id, id));
    return true;
  } catch (error) {
    console.error("[Database] Failed to update logistics task route:", error);
    return false;
  }
}

/**
 * 创建起降点
 */
export async function createUavSite(data: InsertUavSite) {
  const db = await getDb();
  if (!db) return undefined;
  try {
    const result = await db.insert(uavSites).values(data);
    return result;
  } catch (error) {
    console.error("[Database] Failed to create UAV site:", error);
    return undefined;
  }
}

/**
 * 创建禁飞区
 */
export async function createNoFlyZone(data: InsertNoFlyZone) {
  const db = await getDb();
  if (!db) return undefined;
  try {
    const result = await db.insert(noFlyZones).values(data);
    return result;
  } catch (error) {
    console.error("[Database] Failed to create no-fly zone:", error);
    return undefined;
  }
}

// TODO: add feature queries here as your schema grows.
