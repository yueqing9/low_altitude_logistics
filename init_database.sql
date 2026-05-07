-- ============================================================================
-- 低空物流管理与智能路径规划系统 - 数据库初始化脚本
-- ============================================================================
-- 使用方法：
-- 1. 在 MySQL 中执行：mysql -u root -proot < init_database.sql
-- 或
-- 2. 在 MySQL 命令行中执行：source init_database.sql
-- ============================================================================

-- 创建数据库
CREATE DATABASE IF NOT EXISTS low_altitude_logistics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE low_altitude_logistics;

-- ============================================================================
-- 创建表结构
-- ============================================================================

-- 用户表
CREATE TABLE IF NOT EXISTS `users` (
  `id` int AUTO_INCREMENT NOT NULL,
  `openId` varchar(64) NOT NULL,
  `name` text,
  `email` varchar(320),
  `loginMethod` varchar(64),
  `role` enum('user','admin') NOT NULL DEFAULT 'user',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `lastSignedIn` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `users_id` PRIMARY KEY(`id`),
  CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 物流任务表
CREATE TABLE IF NOT EXISTS `logistics_tasks` (
  `id` int AUTO_INCREMENT NOT NULL,
  `task_id` varchar(64) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `start_point` varchar(500) NOT NULL,
  `start_altitude` float NOT NULL DEFAULT 0,
  `end_point` varchar(500) NOT NULL,
  `end_altitude` float NOT NULL DEFAULT 0,
  `status` enum('PENDING','IN_PROGRESS','COMPLETED','FAILED') NOT NULL DEFAULT 'PENDING',
  `planned_route` text,
  `actual_route` text,
  `estimated_duration` int,
  `actual_duration` int,
  `cargo_weight` decimal(10,2),
  `priority` int NOT NULL DEFAULT 5,
  `assigned_uav_id` varchar(64),
  `created_by` int,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `completedAt` timestamp,
  CONSTRAINT `logistics_tasks_id` PRIMARY KEY(`id`),
  CONSTRAINT `logistics_tasks_task_id_unique` UNIQUE(`task_id`),
  INDEX `idx_start_point` (`start_point`),
  INDEX `idx_end_point` (`end_point`),
  INDEX `idx_status` (`status`),
  INDEX `idx_task_id` (`task_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 禁飞区表
CREATE TABLE IF NOT EXISTS `no_fly_zones` (
  `id` int AUTO_INCREMENT NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `boundary` text NOT NULL,
  `min_altitude` float NOT NULL DEFAULT 0,
  `max_altitude` float NOT NULL,
  `zone_type` enum('AIRPORT','RESTRICTED','TEMPORARY') NOT NULL,
  `status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `priority` int NOT NULL DEFAULT 1,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `no_fly_zones_id` PRIMARY KEY(`id`),
  INDEX `idx_boundary` (`boundary`(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 起降点表
CREATE TABLE IF NOT EXISTS `uav_sites` (
  `id` int AUTO_INCREMENT NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `location` varchar(500) NOT NULL,
  `altitude` float NOT NULL DEFAULT 0,
  `status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `capacity` int NOT NULL DEFAULT 5,
  `current_uav_count` int NOT NULL DEFAULT 0,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `uav_sites_id` PRIMARY KEY(`id`),
  INDEX `idx_location` (`location`(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 插入试点数据
-- ============================================================================

-- 插入起降点数据
INSERT INTO `uav_sites` (`name`, `description`, `location`, `altitude`, `status`, `capacity`, `current_uav_count`) VALUES
('苏州古城区起降点', '位于苏州古城区的无人机起降点', '{"type":"Point","coordinates":[120.5954,31.2989]}', 10, 'ACTIVE', 5, 0),
('苏州工业园区起降点', '位于苏州工业园区的无人机起降点', '{"type":"Point","coordinates":[120.6741,31.2989]}', 15, 'ACTIVE', 8, 0),
('苏州高新区起降点', '位于苏州高新区的无人机起降点', '{"type":"Point","coordinates":[120.5954,31.3489]}', 12, 'ACTIVE', 6, 0);

-- 插入禁飞区数据
INSERT INTO `no_fly_zones` (`name`, `description`, `boundary`, `min_altitude`, `max_altitude`, `zone_type`, `status`, `priority`) VALUES
('苏州古城区禁飞区', '苏州古城区周边禁飞区', '{"type":"Polygon","coordinates":[[[120.5854,31.2889],[120.6054,31.2889],[120.6054,31.3089],[120.5854,31.3089],[120.5854,31.2889]]]}', 0, 50, 'RESTRICTED', 'ACTIVE', 1),
('苏州工业园区禁飞区', '苏州工业园区周边禁飞区', '{"type":"Polygon","coordinates":[[[120.6641,31.2889],[120.6841,31.2889],[120.6841,31.3089],[120.6641,31.3089],[120.6641,31.2889]]]}', 0, 60, 'RESTRICTED', 'ACTIVE', 1),
('苏州高新区禁飞区', '苏州高新区周边禁飞区', '{"type":"Polygon","coordinates":[[[120.5854,31.3389],[120.6054,31.3389],[120.6054,31.3589],[120.5854,31.3589],[120.5854,31.3389]]]}', 0, 55, 'RESTRICTED', 'ACTIVE', 1);

-- 插入物流任务数据
INSERT INTO `logistics_tasks` (`task_id`, `name`, `description`, `start_point`, `start_altitude`, `end_point`, `end_altitude`, `status`, `cargo_weight`, `priority`, `estimated_duration`) VALUES
('task_demo_001', '工业园区到古城区快递配送', '从苏州工业园区快递配送中心运送快递到古城区配送点', '{"type":"Point","coordinates":[120.6741,31.2989]}', 15, '{"type":"Point","coordinates":[120.5954,31.2989]}', 10, 'PENDING', 2.50, 7, 1200),
('task_demo_002', '高新区到工业园区物资运输', '从苏州高新区仓库运送物资到工业园区分拣中心', '{"type":"Point","coordinates":[120.5954,31.3489]}', 12, '{"type":"Point","coordinates":[120.6741,31.2989]}', 15, 'PENDING', 5.00, 5, 1800);

-- ============================================================================
-- 验证数据
-- ============================================================================

-- 查看所有表
SHOW TABLES;

-- 查看用户表记录数
SELECT COUNT(*) as user_count FROM users;

-- 查看起降点数据
SELECT COUNT(*) as site_count FROM uav_sites;

-- 查看禁飞区数据
SELECT COUNT(*) as zone_count FROM no_fly_zones;

-- 查看物流任务数据
SELECT COUNT(*) as task_count FROM logistics_tasks;

-- ============================================================================
-- 初始化完成
-- ============================================================================
-- 数据库初始化完成！
-- 已创建 4 个表：users, logistics_tasks, no_fly_zones, uav_sites
-- 已插入试点数据：
--   - 3 个起降点
--   - 3 个禁飞区
--   - 2 个物流任务
-- ============================================================================
