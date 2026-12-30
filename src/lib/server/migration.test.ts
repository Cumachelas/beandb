import Database from 'better-sqlite3';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it } from 'vitest';

// Datenbank im Stand von 2.1.0 bauen, Daten hinein, dann wie beim Update öffnen
const dir = mkdtempSync(join(tmpdir(), 'beandb-alt-'));
process.env.DATA_DIR = dir;
let db: Database.Database | undefined, old: Database.Database | undefined;
afterAll(() => {
	db?.close();
	if (old?.open) old.close();
	rmSync(dir, { recursive: true, force: true });
});

it('übernimmt Daten aus 2.1.0', async () => {
	mkdirSync(dir, { recursive: true });
	old = new Database(join(dir, 'beandb.sqlite'));
	old.pragma('foreign_keys = OFF');
	old.exec('CREATE TABLE __drizzle_migrations (id INTEGER PRIMARY KEY, hash text NOT NULL, created_at numeric)');
	const { entries } = JSON.parse(readFileSync('drizzle/meta/_journal.json', 'utf8')) as { entries: { idx: number; tag: string; when: number }[] };
	for (const e of entries.filter((x) => x.idx <= 4)) {
		const sql = readFileSync(`drizzle/${e.tag}.sql`, 'utf8');
		for (const s of sql.split('--> statement-breakpoint')) if (s.trim()) old.exec(s);
		old.prepare('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)').run(createHash('sha256').update(sql).digest('hex'), e.when);
	}
	old.exec(`
		INSERT INTO users (id, name, passwordHash, settings, createdAt) VALUES (1, 'a', 'x', '{}', 1), (2, 'b', 'x', '{"share":true}', 1), (3, 'c', 'x', NULL, 1);
		INSERT INTO roasters (id, name, createdAt) VALUES (1, 'R', 1);
		INSERT INTO products (id, roasterId, name, arabica, createdAt) VALUES (1, 1, 'K', 80, 1);
		INSERT INTO bags (id, productId, weight, finishedAt, createdAt) VALUES (1, 1, 250, NULL, 1), (2, 1, 250, NULL, 1), (3, 1, 250, 99, 1);
		INSERT INTO grinders (id, name, step, createdAt) VALUES (1, 'A', 1, 1), (2, 'B', 0.33, 1), (3, 'C', 0.1, 1), (4, 'D', NULL, 1);
		INSERT INTO recipes (id, name, method, params, steps, createdAt) VALUES (1, 'espresso 1:2', 'espresso', '{}', '[]', 1);
	`);
	const brew = old.prepare(`INSERT INTO brews (id, userId, productId, bagId, method, balance, strength, uneven, taste, brewedAt, params, steps) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, '{}', '[]')`);
	brew.run(1, 1, 1, 'v60', -2, 1, 0, '{"sweetness":4,"finish":3}', 500);
	brew.run(2, 1, 1, 'v60', 0, null, 0, '{"acidity":4}', 400);
	brew.run(3, 2, null, 'v60', null, -2, 1, '{}', 300);
	brew.run(4, 2, null, 'v60', 1, null, 0, '{}', 200);
	brew.run(5, 2, null, 'v60', null, null, 0, '{}', 100);
	old.close();

	db = (await import('../../../scripts/open-db.js')).openDb();
	const all = (sql: string) => db!.prepare(sql).raw().all();
	// Bestehende Nutzer sehen die Einrichtung nicht
	expect(all('SELECT count(*) FROM users WHERE settings IS NULL')).toEqual([[0]]);
	expect(all('SELECT id, private FROM brews ORDER BY id')).toEqual([[1, 1], [2, 1], [3, 0], [4, 0], [5, 0]]);
	expect((all('SELECT taste FROM brews ORDER BY id') as [string][]).map(([t]) => JSON.parse(t))).toEqual([
		{ sweetness: 4, finish: 3, acidity: 5, body: 4 }, { acidity: 4, bitterness: 3 }, { acidity: 5, bitterness: 5, body: 1 }, { bitterness: 4 }, {}
	]);
	expect(all('SELECT id, openedAt, loss FROM bags ORDER BY id')).toEqual([[1, 400, 0], [2, null, 0], [3, 99, 0]]);
	expect(all('SELECT id, parts FROM grinders ORDER BY id')).toEqual([[1, 1], [2, 3], [3, null], [4, null]]);
	// Ein eigenes Rezept mit demselben Namen bleibt das einzige
	expect(all("SELECT count(*) FROM recipes WHERE name = 'Espresso 1:2' COLLATE NOCASE")).toEqual([[1]]);
	expect(all('SELECT count(*) FROM recipes')).toEqual([[8]]);
	expect(all('SELECT arabica FROM products')).toEqual([[80]]);
	expect(db.pragma('foreign_key_check')).toEqual([]);
});
