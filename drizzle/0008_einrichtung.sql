-- Ohne gespeicherte Einstellungen startet die Einrichtung. Wer beandb schon benutzt, soll sie nicht sehen.
UPDATE `users` SET `settings` = '{}' WHERE `settings` IS NULL;
