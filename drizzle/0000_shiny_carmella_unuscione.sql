CREATE TABLE `logistics_tasks` (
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
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`completedAt` timestamp,
	CONSTRAINT `logistics_tasks_id` PRIMARY KEY(`id`),
	CONSTRAINT `logistics_tasks_task_id_unique` UNIQUE(`task_id`)
);
--> statement-breakpoint
CREATE TABLE `no_fly_zones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`boundary` text NOT NULL,
	`min_altitude` float NOT NULL DEFAULT 0,
	`max_altitude` float NOT NULL,
	`zone_type` enum('AIRPORT','RESTRICTED','TEMPORARY') NOT NULL,
	`status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
	`priority` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `no_fly_zones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uav_sites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`location` varchar(500) NOT NULL,
	`altitude` float NOT NULL DEFAULT 0,
	`status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
	`capacity` int NOT NULL DEFAULT 5,
	`current_uav_count` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uav_sites_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE INDEX `idx_start_point` ON `logistics_tasks` (`start_point`);--> statement-breakpoint
CREATE INDEX `idx_end_point` ON `logistics_tasks` (`end_point`);--> statement-breakpoint
CREATE INDEX `idx_status` ON `logistics_tasks` (`status`);--> statement-breakpoint
CREATE INDEX `idx_task_id` ON `logistics_tasks` (`task_id`);--> statement-breakpoint
CREATE INDEX `idx_boundary` ON `no_fly_zones` (`boundary`);--> statement-breakpoint
CREATE INDEX `idx_location` ON `uav_sites` (`location`);