import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Echte Datenbank in einem Wegwerf-Ordner, mit allen Migrationen
const dir = mkdtempSync(join(tmpdir(), 'beandb-test-'));
process.env.DATA_DIR = join(dir, 'data');
process.env.BACKUP_DIR = join(dir, 'backups');
const repo = await import('./repo.ts');
const accounts = await import('./accounts.ts');
const { sqlite } = await import('./db.ts');
const care = await import('./care.ts');
const tasting = await import('./tasting.ts');
const water = await import('./water.ts');
const backup = await import('../../../scripts/backup-run.js');
afterAll(() => {
	if (sqlite.open) sqlite.close();
	rmSync(dir, { recursive: true, force: true });
});

let anna = 0, ben = 0, hambela = 0, kieni = 0;
const v60 = (p: object = {}) => ({ values: { dose: 15, yield: 220, time: 180, params: { water: 250 }, steps: [] }, ...p });

beforeAll(async () => {
	anna = await accounts.createFirstUser('Anna', 'geheimgeheim');
	ben = await accounts.createUser('ben', 'geheimgeheim');
	// Versetzte Nummern, damit verwechselte Tabellen auffallen
	const wegwerf = await repo.saveProduct(anna, { name: 'Wegwerf', roaster: 'Zuerst' });
	await repo.deleteProduct(anna, wegwerf);
	hambela = await repo.saveProduct(anna, { name: 'Hambela', roaster: 'Stoll', roastFor: 'omni', flavors: ['Jasmin'], origins: [{ country: 'Äthiopien', region: 'Guji' }], bag: { roastDate: '2026-01-01', weight: 250, price: 20 } });
	kieni = await repo.saveProduct(anna, { name: 'Kieni', roaster: 'stoll', bag: { weight: 100 } });
});

describe('Zähler in Unterabfragen', () => {
	it('rechnen Packungen, Mühlen, Geräte, Rezepte und Nutzer einzeln', async () => {
		const [bag] = repo.listBags(hambela);
		const recipeId = repo.saveRecipe(anna, 'v60', v60({ name: 'Standard' }));
		repo.saveGrinder({ name: 'Leer' });
		for (let i = 0; i < 3; i++) await repo.saveBrew(anna, 'v60', v60({ productId: hambela, bagId: bag!.id, recipeId, newGrinder: 'C40', newBrewer: 'Hario', rating: 3 + (i % 3) }));
		await repo.saveBrew(ben, 'v60', v60({ productId: kieni, bagId: repo.listBags(kieni)[0]!.id, newGrinder: 'c40' }));

		expect(repo.listBags(hambela)[0]).toMatchObject({ used: 45, brewCount: 3 });
		expect(repo.listBags(kieni)[0]).toMatchObject({ used: 15, brewCount: 1 });
		expect(repo.listRoasters().map((r) => [r.name, r.products])).toEqual([['Stoll', 2], ['Zuerst', 0]]);
		expect(repo.listGrinders().map((g) => [g.name, g.used])).toEqual([['C40', 4], ['Leer', 0]]);
		expect(repo.listBrewers().map((g) => [g.name, g.used])).toEqual([['Hario', 3]]);
		expect(repo.listRecipes()[0]).toMatchObject({ used: 3, rating: 4 });
		expect(accounts.listUsers().map((u) => [u.name, u.brews])).toEqual([['anna', 3], ['ben', 1]]);
		expect(repo.listProducts(ben).map((p) => [p.name, p.brews])).toEqual(expect.arrayContaining([['Hambela', 0], ['Kieni', 1]]));
	});
});

describe('Wer sieht was', () => {
	it('fremde Brühungen erst nach dem Teilen, ändern nie', async () => {
		const id = repo.listBrews(ben)[0]!.id;
		expect(repo.getBrew(id, anna)).toBeUndefined();
		expect(repo.listSharedBrews(anna)).toEqual([]);
		accounts.saveSettings(ben, { share: true });
		expect(repo.getBrew(id, anna)).toMatchObject({ mine: false, by: 'ben' });
		expect(repo.getOwnBrew(id, anna)).toBeUndefined();
		repo.rateBrew(anna, id, 1);
		await repo.deleteBrew(anna, id);
		expect(repo.getBrew(id, ben)!.rating).toBeNull();
	});
	it('Merker sind persönlich', () => {
		expect(repo.toggleMark(anna, hambela, 'favorit')).toBe(true);
		expect(repo.listProducts(anna).find((p) => p.id === hambela)!.favorite).toBe(true);
		expect(repo.listProducts(ben).find((p) => p.id === hambela)!.favorite).toBe(false);
	});
});

describe('Brühen', () => {
	it('füllt mit den letzten Werten vor, gemessene Zeit nur als Ziel', () => {
		const p = repo.prefill(anna, hambela, 'v60');
		expect(p).toMatchObject({ source: 'letzte', target: { time: 180 }, bagId: repo.listBags(hambela)[0]!.id });
		expect(p.values).toMatchObject({ dose: 15, time: null, params: { water: 250 } });
	});
	it('speichert denselben Entwurf nur einmal', async () => {
		const p = v60({ productId: hambela, clientKey: 'k1' });
		expect(await repo.saveBrew(anna, 'v60', p)).toBe(await repo.saveBrew(anna, 'v60', p));
	});
	it('nimmt keine Packung eines anderen Kaffees', async () => {
		const id = await repo.saveBrew(anna, 'v60', v60({ productId: hambela, bagId: repo.listBags(kieni)[0]!.id }));
		expect(repo.getBrew(id, anna)!.bagId).toBeNull();
	});
	it('behält die Brühung, wenn Packung oder Rezept verschwinden', async () => {
		const id = await repo.saveBrew(anna, 'v60', v60({ productId: kieni, newBag: { weight: 200 }, recipeId: repo.listRecipes()[0]!.id }));
		repo.deleteBag(repo.getBrew(id, anna)!.bagId!);
		repo.deleteRecipe(repo.listRecipes()[0]!.id);
		expect(repo.getBrew(id, anna)).toMatchObject({ bagId: null, recipeId: null });
	});
});

describe('Suche', () => {
	it('findet nach Land, Aroma und mehreren Wörtern', () => {
		expect(repo.search(anna, 'äthiopien jasmin')!.products.map((p) => p.name)).toEqual(['Hambela']);
		expect(repo.search(anna, '100%_')!.brews).toEqual([]);
		expect(repo.search(anna, '  ')).toBeNull();
	});
});

describe('Einfrieren', () => {
	const bagOf = () => repo.listBags(hambela)[0]!;
	it('friert ein, taut auf und verhindert ein zweites Mal', () => {
		const id = bagOf().id;
		repo.freezeBag(id, true);
		expect(bagOf().frozenAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		repo.freezeBag(id, false);
		expect(bagOf()).toMatchObject({ frozenAt: null, thawedAt: null });
		repo.saveBag(hambela, { roastDate: '2026-01-01', weight: 250, price: 20, frozenAt: '2026-01-10' }, id);
		repo.freezeBag(id, false);
		expect(bagOf().thawedAt).not.toBeNull();
		expect(() => repo.freezeBag(id, true)).toThrow('Schon einmal aufgetaut');
	});
	it('lehnt unmögliche Daten ab', () => {
		expect(() => repo.saveBag(hambela, { roastDate: '2026-01-10', frozenAt: '2026-01-01' })).toThrow('vor dem Rösten');
		expect(() => repo.saveBag(hambela, { frozenAt: '2026-01-10', thawedAt: '2026-01-01' })).toThrow('vor dem Einfrieren');
	});
});

describe('Balance', () => {
	it('speichert „beides“ statt sauer oder bitter', async () => {
		const id = await repo.saveBrew(anna, 'v60', v60({ productId: hambela, uneven: true, balance: 2 }));
		expect(repo.getBrew(id, anna)).toMatchObject({ uneven: true, balance: null });
		await repo.deleteBrew(anna, id);
	});
});

describe('Pflege', () => {
	it('zählt nur Brühungen mit diesem Gerät seit dem letzten Mal', async () => {
		const c40 = repo.listGrinders().find((g) => g.name === 'C40')!.id;
		const hario = repo.listBrewers()[0]!.id;
		care.saveCare({ name: 'Bürsten', everyBrews: 2, grinderId: c40 });
		care.saveCare({ name: 'Spülen', everyDays: 7, brewerId: hario });
		expect(() => care.saveCare({ name: 'bürsten', everyDays: 1, grinderId: c40 })).toThrow('schon auf der Liste');
		expect(() => care.saveCare({ name: 'Leer', grinderId: c40 })).toThrow('Wie oft');
		expect(() => care.saveCare({ name: 'X', everyDays: 1, grinderId: 999 })).toThrow('Wähle');
		const task = () => care.listCares().find((c) => c.name === 'Bürsten')!;
		expect(task()).toMatchObject({ brews: 0, gear: 'C40', state: { due: false } });
		const later = { brewedAt: Date.now() + 60_000 };
		for (let i = 0; i < 2; i++) await repo.saveBrew(anna, 'v60', { ...v60({ productId: kieni, newGrinder: 'C40' }), ...later });
		await repo.saveBrew(anna, 'v60', { ...v60({ productId: kieni, newGrinder: 'Leer' }), ...later });
		expect(task()).toMatchObject({ brews: 2, state: { due: true } });
		expect(care.listCares()[0]!.name).toBe('Bürsten');
		care.doneCare(ben, task().id);
		expect(task()).toMatchObject({ by: 'ben' });
		expect(task().last).not.toBeNull();
		care.undoCare(task().id);
		expect(task()).toMatchObject({ last: null, by: null, brews: 2 });
		expect(() => care.doneCare(ben, 999)).toThrow('nicht mehr');
	});
});

describe('Wasser', () => {
	it('prüft Namen und Grenzen', () => {
		water.saveWater({ name: 'Leitung', gh: 150, kh: 130 });
		expect(() => water.saveWater({ name: 'LEITUNG' })).toThrow('gibt es schon');
		expect(() => water.saveWater({ name: 'X', gh: -1 })).toThrow('Gesamthärte');
		expect(water.listWaters()).toHaveLength(1);
	});
});

describe('Blindverkostung', () => {
	it('verrät die Kaffees erst nach dem Auflösen', async () => {
		const id = tasting.createTasting(anna, { products: [hambela, kieni, kieni] });
		const blind = tasting.getTasting(anna, id)!;
		expect(blind.cups).toHaveLength(2);
		expect(JSON.stringify(blind)).not.toMatch(/Hambela|Kieni|productId/);
		expect(tasting.getTasting(ben, id)).toBeUndefined();
		expect(tasting.getTasting(anna, id, true)!.cups.map((c) => c.coffee!.name).sort()).toEqual(['Hambela', 'Kieni']);
		const [a, b] = blind.cups;
		expect(() => tasting.revealTasting(anna, id, { cups: [{ code: a!.code, score: 5 }] })).toThrow('jeder Tasse');
		expect(() => tasting.revealTasting(ben, id, { cups: [] })).toThrow('nicht mehr');
		tasting.revealTasting(anna, id, { cups: [{ code: a!.code, score: 5 }, { code: b!.code, score: 8, flavors: ['Jasmin'] }] });
		const open = tasting.getTasting(anna, id)!;
		expect(open.cups[0]).toMatchObject({ code: b!.code, score: 8, flavors: ['Jasmin'] });
		expect(open.cups[0]!.coffee!.id).toBeGreaterThan(0);
		expect(tasting.listTastings(anna)[0]!.winner).toBe(open.cups[0]!.coffee!.name);
		expect(() => tasting.revealTasting(anna, id, { cups: [] })).toThrow('schon aufgelöst');
		expect(() => tasting.createTasting(anna, { products: [hambela] })).toThrow('mindestens zwei');
	});
});

describe('Nutzer', () => {
	it('lässt immer mindestens einen Verwalter übrig', () => {
		expect(() => accounts.setAdmin(anna, false)).toThrow('Mindestens');
	});
	it('erlaubt die Einrichtung nur ohne Nutzer', async () => {
		await expect(accounts.createFirstUser('eva', 'geheimgeheim')).rejects.toThrow('schon einen Nutzer');
		await expect(accounts.createUser('BEN', 'geheimgeheim')).rejects.toThrow('gibt es schon');
		await expect(accounts.createUser('eva', 'kurz')).rejects.toThrow('Zeichen');
	});
	it('löscht Konto und Brühungen, aber keine Kaffees', async () => {
		await accounts.deleteUser(ben, anna);
		expect(accounts.listUsers().map((u) => u.name)).toEqual(['anna']);
		expect(repo.listProducts(anna)).toHaveLength(2);
		expect(sqlite.pragma('foreign_key_check')).toEqual([]);
	});
});

describe('Backup', () => {
	const run = (script: string, ...args: string[]) => spawnSync(process.execPath, [join('scripts', script), ...args], { env: process.env, encoding: 'utf8' });
	const backups = join(dir, 'backups');
	it('sichert vor dem Update unter eigenem Namen und spielt geprüft zurück', async () => {
		const day = await backup.runBackup(sqlite);
		const before = run('backup.js', '--vor-update').stdout.trim();
		expect(before).toMatch(/beandb-vor-update-[\d-]+\.sqlite$/);
		expect(before).not.toBe(day.target);
		expect(readdirSync(backups).filter((f) => /tmp|wal|shm/.test(f))).toEqual([]);

		// Danach geht etwas kaputt, und das Backup holt es zurück
		const products = repo.listProducts(anna).length;
		sqlite.exec("DELETE FROM marks; UPDATE roasters SET name = 'Kaputt'");
		const name = before.split(/[\\/]/).pop()!;
		sqlite.close();
		const back = run('restore.js', name);
		expect(back.stderr).toBe('');
		expect(back.stdout).toMatch(/Bisheriger Stand gesichert[\s\S]*Zurückgespielt/);
		const { default: Database } = await import('better-sqlite3');
		const db = new Database(join(dir, 'data', 'beandb.sqlite'));
		expect(db.prepare('SELECT count(*) FROM products').pluck().get()).toBe(products);
		expect(db.prepare("SELECT count(*) FROM roasters WHERE name = 'Kaputt'").pluck().get()).toBe(0);
		db.close();
		expect(readdirSync(backups).some((f) => f.startsWith('beandb-vor-restore-'))).toBe(true);
	});
	it('lehnt kaputte und unbekannte Dateien ab, ohne etwas zu ändern', () => {
		const live = join(dir, 'data', 'beandb.sqlite');
		const now = readFileSync(live);
		writeFileSync(join(backups, 'beandb-2020-01-01.sqlite'), 'kein sqlite');
		for (const [file, text] of [['beandb-2020-01-01.sqlite', 'not a database'], ['../../etwas.sqlite', 'gibt es nicht']] as const) {
			const r = run('restore.js', file);
			expect(r.status).toBe(1);
			expect(r.stderr).toContain(text);
		}
		expect(readFileSync(live).equals(now)).toBe(true);
		expect(existsSync(`${live}.neu`)).toBe(false);
	});
	it('holt auch eine unlesbare Datenbank zurück und behält sie als Kopie', () => {
		writeFileSync(join(dir, 'data', 'beandb.sqlite'), 'zerstört');
		const name = readdirSync(backups).find((f) => f.startsWith('beandb-vor-update-'))!;
		expect(run('restore.js', name).status).toBe(0);
		expect(readdirSync(join(dir, 'data')).some((f) => f.startsWith('beandb-defekt-'))).toBe(true);
	});
});
