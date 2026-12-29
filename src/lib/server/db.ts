import { building } from '$app/env';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { openDb } from '../../../scripts/open-db.js';
import * as schema from './schema.ts';

// Beim Build werden die Servermodule nur analysiert, dafür keine echte Datenbank anlegen
export const sqlite = building ? new Database(':memory:') : openDb();
export const db = drizzle(sqlite, { schema });
