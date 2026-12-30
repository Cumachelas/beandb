CREATE TABLE `care_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`careId` integer NOT NULL,
	`userId` integer,
	`doneAt` integer NOT NULL,
	FOREIGN KEY (`careId`) REFERENCES `cares`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `care_log_care` ON `care_log` (`careId`,`doneAt`);--> statement-breakpoint
CREATE TABLE `cares` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`grinderId` integer,
	`brewerId` integer,
	`everyDays` integer,
	`everyBrews` integer,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`grinderId`) REFERENCES `grinders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`brewerId`) REFERENCES `brewers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cares_grinder` ON `cares` (`grinderId`);--> statement-breakpoint
CREATE INDEX `cares_brewer` ON `cares` (`brewerId`);--> statement-breakpoint
CREATE TABLE `tastings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` integer NOT NULL,
	`name` text,
	`cups` text NOT NULL,
	`revealedAt` integer,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tastings_user` ON `tastings` (`userId`,`createdAt`);--> statement-breakpoint
CREATE TABLE `waters` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`gh` real,
	`kh` real,
	`notes` text,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `bags` ADD `frozenAt` text;--> statement-breakpoint
ALTER TABLE `bags` ADD `thawedAt` text;--> statement-breakpoint
ALTER TABLE `brews` ADD `uneven` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `bags` SET `frozenAt` = max(date(`createdAt` / 1000, 'unixepoch'), coalesce(`roastDate`, '')) WHERE `frozen` = 1;
