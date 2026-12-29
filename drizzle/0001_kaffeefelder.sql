CREATE TABLE `bags` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`productId` integer NOT NULL,
	`roastDate` text,
	`weight` real,
	`price` real,
	`frozen` integer DEFAULT false NOT NULL,
	`notes` text,
	`finishedAt` integer,
	`createdAt` integer NOT NULL,
	FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `bags_product` ON `bags` (`productId`);
--> statement-breakpoint
CREATE TABLE `brewers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`method` text NOT NULL,
	`notes` text,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `marks` (
	`userId` integer NOT NULL,
	`productId` integer NOT NULL,
	`kind` text NOT NULL,
	PRIMARY KEY(`userId`, `productId`, `kind`),
	FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `brews` ADD `brewerId` integer REFERENCES brewers(id) ON DELETE set null;
--> statement-breakpoint
ALTER TABLE `brews` ADD `bagId` integer REFERENCES bags(id) ON DELETE set null;
--> statement-breakpoint
ALTER TABLE `brews` ADD `balance` integer;
--> statement-breakpoint
ALTER TABLE `brews` ADD `strength` integer;
--> statement-breakpoint
ALTER TABLE `brews` ADD `taste` text DEFAULT '{}' NOT NULL;
--> statement-breakpoint
ALTER TABLE `brews` ADD `flavors` text DEFAULT '[]' NOT NULL;
--> statement-breakpoint
CREATE INDEX `brews_bag` ON `brews` (`bagId`);
--> statement-breakpoint
ALTER TABLE `grinders` ADD `step` real;
--> statement-breakpoint
ALTER TABLE `grinders` ADD `notes` text;
--> statement-breakpoint
ALTER TABLE `products` ADD `origins` text DEFAULT '[]' NOT NULL;
--> statement-breakpoint
ALTER TABLE `products` ADD `kind` text;
--> statement-breakpoint
ALTER TABLE `products` ADD `roastFor` text;
--> statement-breakpoint
ALTER TABLE `products` ADD `roast` integer;
--> statement-breakpoint
ALTER TABLE `products` ADD `flavors` text DEFAULT '[]' NOT NULL;
--> statement-breakpoint
ALTER TABLE `products` ADD `arabica` integer;
--> statement-breakpoint
ALTER TABLE `products` ADD `decaf` integer DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE `products` ADD `certs` text DEFAULT '[]' NOT NULL;
--> statement-breakpoint
ALTER TABLE `products` ADD `score` real;
--> statement-breakpoint
ALTER TABLE `products` ADD `url` text;
--> statement-breakpoint
ALTER TABLE `recipes` ADD `userId` integer REFERENCES users(id) ON DELETE set null;
--> statement-breakpoint
ALTER TABLE `recipes` ADD `source` text;
--> statement-breakpoint
ALTER TABLE `recipes` ADD `brewerId` integer REFERENCES brewers(id) ON DELETE set null;
--> statement-breakpoint
ALTER TABLE `sessions` ADD `createdAt` integer;
--> statement-breakpoint
ALTER TABLE `sessions` ADD `lastSeen` integer;
--> statement-breakpoint
ALTER TABLE `sessions` ADD `device` text;
--> statement-breakpoint
ALTER TABLE `users` ADD `isAdmin` integer DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE `users` ADD `color` text;
--> statement-breakpoint
ALTER TABLE `users` ADD `settings` text;
--> statement-breakpoint
-- Ab hier: Daten aus den alten Freitextfeldern übernehmen
UPDATE `products` SET `origins` = json_array(json_patch('{}', json_object('country', nullif(trim(CASE WHEN instr(`origin`, ',') THEN substr(`origin`, 1, instr(`origin`, ',') - 1) ELSE `origin` END), ''), 'region', CASE WHEN instr(`origin`, ',') THEN nullif(trim(substr(`origin`, instr(`origin`, ',') + 1)), '') END, 'varieties', json(CASE WHEN trim(coalesce(`variety`, '')) <> '' THEN (SELECT json_group_array(trim(value)) FROM json_each('[' || replace(json_quote(`variety`), ',', '","') || ']') WHERE trim(value) <> '') END), 'process', nullif(trim(`process`), ''))))
WHERE trim(coalesce(`origin`, '') || coalesce(`variety`, '') || coalesce(`process`, '')) <> '';
--> statement-breakpoint
UPDATE `products` SET `flavors` = (SELECT json_group_array(trim(value)) FROM json_each('[' || replace(json_quote(`aromas`), ',', '","') || ']') WHERE trim(value) <> '')
WHERE trim(coalesce(`aromas`, '')) <> '';
--> statement-breakpoint
UPDATE `products` SET
	`roast` = CASE lower(trim(`roastLevel`)) WHEN 'hell' THEN 1 WHEN 'mittel' THEN 3 WHEN 'dunkel' THEN 5 END,
	`roastFor` = CASE WHEN lower(`roastLevel`) LIKE '%omni%' THEN 'omni' END;
--> statement-breakpoint
UPDATE `products` SET `notes` = trim(coalesce(`notes`, '') || char(10) || 'Röstgrad: ' || `roastLevel`)
WHERE trim(coalesce(`roastLevel`, '')) <> '' AND `roast` IS NULL AND `roastFor` IS NULL;
--> statement-breakpoint
INSERT INTO `bags` (`productId`, `roastDate`, `createdAt`) SELECT `productId`, `roastDate`, min(`brewedAt`) FROM `brews` WHERE `roastDate` IS NOT NULL GROUP BY `productId`, `roastDate`;
--> statement-breakpoint
UPDATE `brews` SET `bagId` = (SELECT `id` FROM `bags` WHERE `bags`.`productId` = `brews`.`productId` AND `bags`.`roastDate` = `brews`.`roastDate`) WHERE `roastDate` IS NOT NULL;
--> statement-breakpoint
UPDATE `users` SET `isAdmin` = 1 WHERE `id` = (SELECT min(`id`) FROM `users`);
