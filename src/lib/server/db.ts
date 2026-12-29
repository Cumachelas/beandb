import { building } from '$app/env';
import Database from 'better-sqlite3';
import { getTableName, sql, type Column } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { openDb } from '../../../scripts/open-db.js';
import * as schema from './schema.ts';

// Beim Build werden die Servermodule nur analysiert, dafür keine echte Datenbank anlegen
export const sqlite = building ? new Database(':memory:') : openDb();
export const db = drizzle(sqlite, { schema });

/**
 * Spalte der äusseren Abfrage in einer Unterabfrage, immer mit Tabellenname. Drizzle lässt ihn bei
 * Abfragen auf nur eine Tabelle weg, und `"id"` meint in der Unterabfrage dann die falsche Tabelle.
 */
export const outer = (c: Column) => sql`${sql.identifier(getTableName(c.table))}.${sql.identifier(c.name)}`;
