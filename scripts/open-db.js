import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const DATA_DIR = resolve(process.env.DATA_DIR || 'data');
export const PHOTO_DIR = join(DATA_DIR, 'photos');
export const BACKUP_DIR = resolve(process.env.BACKUP_DIR || 'backups');

/** Öffnet die Datenbank und bringt sie auf den aktuellen Stand. */
export function openDb() {
	mkdirSync(PHOTO_DIR, { recursive: true });
	const sqlite = new Database(join(DATA_DIR, 'beandb.sqlite'));
	sqlite.pragma('journal_mode = WAL');
	sqlite.pragma('busy_timeout = 5000');
	// Migrationen können Tabellen neu anlegen, deshalb Fremdschlüssel erst danach einschalten
	sqlite.pragma('foreign_keys = OFF');
	migrate(drizzle(sqlite), { migrationsFolder: resolve('drizzle') });
	sqlite.pragma('foreign_keys = ON');
	return sqlite;
}
