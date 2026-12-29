CREATE TABLE `brews` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` integer NOT NULL,
	`productId` integer NOT NULL,
	`recipeId` integer,
	`method` text NOT NULL,
	`dose` real,
	`yield` real,
	`time` integer,
	`grinderId` integer,
	`grind` text,
	`params` text NOT NULL,
	`steps` text NOT NULL,
	`notes` text,
	`roastDate` text,
	`rating` integer,
	`brewedAt` integer NOT NULL,
	`clientKey` text,
	FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`recipeId`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`grinderId`) REFERENCES `grinders`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `brews_user_time` ON `brews` (`userId`,`brewedAt`);--> statement-breakpoint
CREATE INDEX `brews_product` ON `brews` (`productId`);--> statement-breakpoint
CREATE UNIQUE INDEX `brews_client_key` ON `brews` (`userId`,`clientKey`);--> statement-breakpoint
CREATE TABLE `grinders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `photos` (
	`id` text PRIMARY KEY NOT NULL,
	`userId` integer NOT NULL,
	`roasterId` integer,
	`productId` integer,
	`brewId` integer,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`roasterId`) REFERENCES `roasters`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`brewId`) REFERENCES `brews`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `photos_roaster` ON `photos` (`roasterId`);--> statement-breakpoint
CREATE INDEX `photos_product` ON `photos` (`productId`);--> statement-breakpoint
CREATE INDEX `photos_brew` ON `photos` (`brewId`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`roasterId` integer NOT NULL,
	`name` text NOT NULL,
	`origin` text,
	`variety` text,
	`process` text,
	`roastLevel` text,
	`aromas` text,
	`notes` text,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`roasterId`) REFERENCES `roasters`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `products_roaster` ON `products` (`roasterId`);--> statement-breakpoint
CREATE TABLE `recipes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`productId` integer,
	`method` text NOT NULL,
	`dose` real,
	`yield` real,
	`time` integer,
	`grinderId` integer,
	`grind` text,
	`params` text NOT NULL,
	`steps` text NOT NULL,
	`notes` text,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`grinderId`) REFERENCES `grinders`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE TABLE `roasters` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`location` text,
	`website` text,
	`notes` text,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`userId` integer NOT NULL,
	`expiresAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`passwordHash` text NOT NULL,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_name_unique` ON `users` (`name`);