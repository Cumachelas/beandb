ALTER TABLE `bags` ADD `loss` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bags` ADD `openedAt` integer;--> statement-breakpoint
ALTER TABLE `brews` ADD `private` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `grinders` ADD `parts` integer;--> statement-breakpoint
ALTER TABLE `grinders` ADD `min` real;--> statement-breakpoint
ALTER TABLE `grinders` ADD `max` real;--> statement-breakpoint
ALTER TABLE `photos` ADD `bytes` integer;--> statement-breakpoint
-- Bisher sahen andere nur Brühungen von Leuten, die das Teilen eingeschaltet hatten. Alte bleiben deshalb privat, neue sind öffentlich.
UPDATE `brews` SET `private` = 1 WHERE `userId` NOT IN (SELECT `id` FROM `users` WHERE json_extract(`settings`, '$.share') = 1);
--> statement-breakpoint
-- Aus einer benutzten oder leeren Packung wurde schon gebrüht, also ist sie offen
UPDATE `bags` SET `openedAt` = coalesce((SELECT min(`brewedAt`) FROM `brews` WHERE `brews`.`bagId` = `bags`.`id`), `finishedAt`);
--> statement-breakpoint
UPDATE `grinders` SET `parts` = CASE WHEN `step` = 1 THEN 1 WHEN `step` = 0.5 THEN 2 WHEN `step` BETWEEN 0.33 AND 0.34 THEN 3 WHEN `step` = 0.25 THEN 4 END;
--> statement-breakpoint
-- „Balance“ von sauer bis bitter und „Stärke“ gehen in Säure, Bitterkeit und Körper auf, alle von 1 bis 5
UPDATE `brews` SET `taste` = json_set(`taste`, '$.acidity', CASE WHEN `uneven` THEN 5 ELSE max(3 - `balance`, coalesce(json_extract(`taste`, '$.acidity'), 0)) END) WHERE `uneven` OR `balance` <= 0;
--> statement-breakpoint
UPDATE `brews` SET `taste` = json_set(`taste`, '$.bitterness', CASE WHEN `uneven` THEN 5 ELSE max(3 + `balance`, coalesce(json_extract(`taste`, '$.bitterness'), 0)) END) WHERE `uneven` OR `balance` >= 0;
--> statement-breakpoint
UPDATE `brews` SET `taste` = json_set(`taste`, '$.body', 3 + `strength`) WHERE `strength` IS NOT NULL;
--> statement-breakpoint
-- Bewährte Rezepte zum Start. Danach sind es ganz normale Einträge.
INSERT INTO `recipes` (`name`, `source`, `method`, `dose`, `yield`, `time`, `params`, `steps`, `notes`, `createdAt`) SELECT 'Espresso 1:2', NULL, 'espresso', 18, 36, 28, '{"temp":93}', '[]', 'Der Startpunkt für jede neue Bohne. Menge und Yield fest lassen und nur den Mahlgrad ändern, bis die Zeit passt.', unixepoch() * 1000 WHERE NOT EXISTS (SELECT 1 FROM `recipes` WHERE `method` = 'espresso' AND `name` = 'Espresso 1:2' COLLATE NOCASE);
--> statement-breakpoint
INSERT INTO `recipes` (`name`, `source`, `method`, `dose`, `yield`, `time`, `params`, `steps`, `notes`, `createdAt`) SELECT 'Heller Espresso 1:2,5', NULL, 'espresso', 18, 45, 30, '{"temp":95}', '[]', 'Für helle und Omni-Röstungen: mehr Yield und heisser, damit die Säure nicht spitz wird.', unixepoch() * 1000 WHERE NOT EXISTS (SELECT 1 FROM `recipes` WHERE `method` = 'espresso' AND `name` = 'Heller Espresso 1:2,5' COLLATE NOCASE);
--> statement-breakpoint
INSERT INTO `recipes` (`name`, `source`, `method`, `dose`, `yield`, `time`, `params`, `steps`, `notes`, `createdAt`) SELECT 'Ristretto 1:1,5', NULL, 'espresso', 18, 27, 26, '{"temp":92}', '[]', 'Dicht und süss. Passt zu dunkleren Röstungen und Milch.', unixepoch() * 1000 WHERE NOT EXISTS (SELECT 1 FROM `recipes` WHERE `method` = 'espresso' AND `name` = 'Ristretto 1:1,5' COLLATE NOCASE);
--> statement-breakpoint
INSERT INTO `recipes` (`name`, `source`, `method`, `dose`, `yield`, `time`, `params`, `steps`, `notes`, `createdAt`) SELECT 'V60 für eine Tasse', 'James Hoffmann, https://aeroprecipe.com/recipes/james-hoffmann-better-1-cup-v60-technique', 'v60', 15, 220, 180, '{"water":250,"temp":100,"bloomWater":50,"bloomTime":45}', '[{"at":0,"water":50,"note":"Bloom, dann sanft schwenken"},{"at":45,"water":100},{"at":70,"water":150},{"at":90,"water":200},{"at":110,"water":250,"note":"Danach sanft schwenken"}]', 'Mittelfein mahlen, Wasser direkt nach dem Kochen. Fünf gleich grosse Aufgüsse.', unixepoch() * 1000 WHERE NOT EXISTS (SELECT 1 FROM `recipes` WHERE `method` = 'v60' AND `name` = 'V60 für eine Tasse' COLLATE NOCASE);
--> statement-breakpoint
INSERT INTO `recipes` (`name`, `source`, `method`, `dose`, `yield`, `time`, `params`, `steps`, `notes`, `createdAt`) SELECT '4:6-Methode', 'Tetsu Kasuya, https://en.philocoffea.com/blogs/blog/coffee-brewing-method', 'v60', 20, 260, 210, '{"water":300,"temp":92,"bloomWater":60,"bloomTime":45}', '[{"at":0,"water":60},{"at":45,"water":120},{"at":90,"water":180},{"at":135,"water":240},{"at":165,"water":300}]', 'Grob mahlen. Die ersten 40 % steuern den Geschmack: erster Aufguss kleiner wird süsser, grösser wird frischer. Die restlichen 60 % steuern die Stärke.', unixepoch() * 1000 WHERE NOT EXISTS (SELECT 1 FROM `recipes` WHERE `method` = 'v60' AND `name` = '4:6-Methode' COLLATE NOCASE);
--> statement-breakpoint
INSERT INTO `recipes` (`name`, `source`, `method`, `dose`, `yield`, `time`, `params`, `steps`, `notes`, `createdAt`) SELECT 'Switch Hybrid', 'Tetsu Kasuya, https://honestcoffeeguide.com/brew-recipes/tetsu-kasuya-hybrid-method/', 'switch', 20, 240, 180, '{"water":280,"temp":93,"bloomWater":60,"bloomTime":30}', '[{"at":0,"water":60,"valve":"offen"},{"at":30,"water":120,"valve":"offen","note":"Kessel auf 70 °C abkühlen"},{"at":75,"water":280,"valve":"zu","temp":70},{"at":105,"valve":"offen","note":"Ablaufen lassen"}]', 'Erst Durchlauf, dann Immersion mit kühlerem Wasser. Nach dem zweiten Aufguss kaltes Wasser in den Kessel geben, bis er bei 70 °C ist.', unixepoch() * 1000 WHERE NOT EXISTS (SELECT 1 FROM `recipes` WHERE `method` = 'switch' AND `name` = 'Switch Hybrid' COLLATE NOCASE);
--> statement-breakpoint
INSERT INTO `recipes` (`name`, `source`, `method`, `dose`, `yield`, `time`, `params`, `steps`, `notes`, `createdAt`) SELECT 'Moka mit heissem Wasser', NULL, 'moka', 15, 100, 240, '{"water":150,"heat":"mittel-niedrig","preheated":true}', '[]', 'Kochendes Wasser bis unter das Ventil, Sieb locker füllen und nicht andrücken. Kleine Hitze, vom Herd nehmen, bevor es sprudelt. Mengen an deine Kanne anpassen.', unixepoch() * 1000 WHERE NOT EXISTS (SELECT 1 FROM `recipes` WHERE `method` = 'moka' AND `name` = 'Moka mit heissem Wasser' COLLATE NOCASE);
--> statement-breakpoint
INSERT INTO `recipes` (`name`, `source`, `method`, `dose`, `yield`, `time`, `params`, `steps`, `notes`, `createdAt`) SELECT 'AeroPress ohne Drama', 'James Hoffmann, https://aeroprecipe.com/recipes/james-hoffmann-aeropress-recipe', 'aeropress', 11, 180, 180, '{"water":200,"temp":99,"position":"Normal","pressTime":30}', '[{"at":0,"water":200,"note":"Kolben aufsetzen"},{"at":120,"note":"Sanft schwenken"},{"at":150,"note":"Langsam pressen"}]', 'Feines Ende von mittel. Nicht spülen, nicht vorheizen. Kolben sofort aufsetzen, damit nichts durchtropft.', unixepoch() * 1000 WHERE NOT EXISTS (SELECT 1 FROM `recipes` WHERE `method` = 'aeropress' AND `name` = 'AeroPress ohne Drama' COLLATE NOCASE);