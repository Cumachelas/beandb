CREATE TABLE `cups` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`origin` text,
	`notes` text,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `brews` ADD `cupId` integer REFERENCES cups(id) ON DELETE set null;--> statement-breakpoint
CREATE INDEX `brews_cup` ON `brews` (`cupId`);--> statement-breakpoint
ALTER TABLE `photos` ADD `cupId` integer REFERENCES cups(id) ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `photos_cup` ON `photos` (`cupId`);