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
		expect(repo.listRecipes().find((r) => r.name === 'Standard')).toMatchObject({ used: 3, rating: 4 });
		expect(accounts.listUsers().map((u) => [u.name, u.brews])).toEqual([['anna', 3], ['ben', 1]]);
		expect(repo.listProducts(ben).map((p) => [p.name, p.brews])).toEqual(expect.arrayContaining([['Hambela', 0], ['Kieni', 1]]));
	});
});

describe('Wer sieht was', () => {
	it('fremde Brühungen ausser privaten', async () => {
		const secret = await repo.saveBrew(ben, 'v60', v60({ productId: kieni, private: true }));
		expect(repo.getBrew(secret, anna)).toBeUndefined();
		expect(repo.getBrew(secret, ben)).toMatchObject({ private: true, mine: true });
		const id = repo.listBrews(ben).find((b) => !b.private)!.id;
		expect(repo.listSharedBrews(anna).map((b) => b.id)).toEqual([id]);
		expect(repo.listAllBrews(anna)).toHaveLength(4);
		expect(repo.countPrivate(ben)).toBe(1);
		repo.publishBrews(ben);
		expect(repo.listSharedBrews(anna)).toHaveLength(2);
		await repo.deleteBrew(ben, secret);
		expect(repo.getBrew(id, anna)).toMatchObject({ mine: false, by: 'ben' });
		expect(repo.getOwnBrew(id, anna)).toBeUndefined();
	});
	it('bearbeiten dürfen alle, was nicht privat ist', async () => {
		const open = await repo.saveBrew(ben, 'v60', v60({ productId: kieni }));
		const secret = await repo.saveBrew(ben, 'v60', v60({ productId: kieni, private: true, rating: 4 }));
		const photo = (userId: number) => { const id = crypto.randomUUID(); sqlite.prepare('INSERT INTO photos (id, userId, createdAt) VALUES (?, ?, ?)').run(id, userId, Date.now()); return id; };
		const [his, hers] = [photo(ben), photo(anna)];
		await repo.saveBrew(ben, 'v60', v60({ productId: kieni, photoIds: [his] }), open);

		// Verbergen und löschen bleibt Sache von Ben
		await repo.saveBrew(anna, 'v60', v60({ productId: kieni, notes: 'Von Anna', private: true, photoIds: [his, hers] }), open);
		expect(repo.getBrew(open, ben)).toMatchObject({ notes: 'Von Anna', private: false, mine: true, by: 'ben' });
		expect(sqlite.prepare('SELECT userId FROM photos WHERE brewId = ?').pluck().all(open)).toEqual([ben, ben]);
		repo.rateBrew(anna, open, 2);
		await repo.deleteBrew(anna, open);
		expect(repo.getBrew(open, ben)!.rating).toBe(2);

		await expect(repo.saveBrew(anna, 'v60', v60({ productId: kieni, notes: 'Heimlich' }), secret)).rejects.toThrow('privat');
		repo.rateBrew(anna, secret, 1);
		expect(repo.getBrew(secret, ben)).toMatchObject({ notes: null, rating: 4, private: true });
		for (const id of [open, secret]) await repo.deleteBrew(ben, id);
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
		expect(p).toMatchObject({ source: 'letzte', target: 180, bagId: repo.listBags(hambela)[0]!.id });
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
		const id = await repo.saveBrew(anna, 'v60', v60({ productId: kieni, newBag: { weight: 200 }, recipeId: repo.listRecipes().find((r) => r.name === 'Standard')!.id }));
		repo.deleteBag(repo.getBrew(id, anna)!.bagId!);
		repo.deleteRecipe(repo.getBrew(id, anna)!.recipeId!);
		expect(repo.getBrew(id, anna)).toMatchObject({ bagId: null, recipeId: null });
	});
});

describe('Suche in den Brühungen', () => {
	it('findet Kaffee, Aroma und Notiz, Platzhalter gelten wörtlich', async () => {
		const id = await repo.saveBrew(anna, 'v60', v60({ productId: kieni, flavors: ['Rhabarber'], notes: 'Sonntag' }));
		for (const q of ['rhabarber', 'sonntag']) expect(repo.listBrews(anna, { q }).map((b) => b.id)).toEqual([id]);
		expect(repo.listBrews(anna, { q: '100%_' })).toEqual([]);
		await repo.deleteBrew(anna, id);
	});
});

describe('Mitgelieferte Rezepte', () => {
	it('sind normale Einträge und lassen sich löschen', () => {
		const list = repo.listRecipes();
		expect(list).toHaveLength(8);
		for (const { id } of list) {
			const r = repo.getRecipe(id)!;
			// Jedes besteht dieselbe Prüfung wie ein eigenes und kommt unverändert wieder heraus
			repo.saveRecipe(anna, r.method, { ...r, values: repo.pickValues(r) }, id);
			expect(repo.pickValues(repo.getRecipe(id)!), r.name).toEqual(repo.pickValues(r));
			const last = r.steps.findLast((s) => s.water != null);
			if (last) expect(last.water, r.name).toBe(r.params.water);
		}
		repo.deleteRecipe(list[0]!.id);
		expect(repo.listRecipes()).toHaveLength(7);
	});
});

describe('Packung öffnen und nachwiegen', () => {
	it('ist zuerst zu, die erste Brühung öffnet sie', async () => {
		repo.saveBag(kieni, { weight: 250 });
		const bag = () => repo.listBags(kieni).find((b) => b.weight === 250)!;
		expect(bag().openedAt).toBeNull();
		repo.openBag(bag().id);
		repo.closeBag(bag().id);
		expect(bag().openedAt).toBeNull();
		const at = Date.now() - 3_600_000;
		const brew = await repo.saveBrew(anna, 'v60', v60({ productId: kieni, bagId: bag().id, brewedAt: at }));
		expect(bag().openedAt).toBe(at);
		expect(() => repo.closeBag(bag().id)).toThrow('schon gebrüht');

		// 250 g drin, 15 verbraucht, die Waage zeigt 200
		repo.correctBag(bag().id, 200);
		expect(bag()).toMatchObject({ weight: 250, loss: 35 });
		expect(() => repo.correctBag(bag().id, 300)).toThrow('nur 250 g');
		expect(() => repo.correctBag(bag().id, null)).toThrow('noch drin');
		repo.correctBag(bag().id, 240);
		expect(bag().loss).toBe(-5);
		await repo.deleteBrew(anna, brew);
		repo.deleteBag(bag().id);
	});
	it('kennt danach den Inhalt, auch wenn er nie erfasst wurde', () => {
		repo.saveBag(kieni, { notes: 'ohne Angabe' });
		const bag = () => repo.listBags(kieni).find((b) => b.notes === 'ohne Angabe')!;
		repo.correctBag(bag().id, 120);
		expect(bag()).toMatchObject({ weight: 120, loss: 0 });
		repo.deleteBag(bag().id);
	});
});

describe('Tassen', () => {
	it('hängen an der Brühung und überleben deren Löschen, umgekehrt auch', async () => {
		const cup = await repo.saveCup(anna, { name: 'Blaue', origin: 'Lissabon' });
		await expect(repo.saveCup(anna, { name: 'BLAUE' })).rejects.toThrow('gibt es schon');
		const a = await repo.saveBrew(anna, 'v60', v60({ productId: kieni, cupId: cup }));
		const b = await repo.saveBrew(anna, 'v60', v60({ productId: kieni, newCup: 'Grüne' }));
		const again = await repo.saveBrew(anna, 'v60', v60({ productId: kieni, newCup: 'grüne', cupId: cup }));
		expect(repo.getBrew(a, ben)).toMatchObject({ cup: 'Blaue', cupOrigin: 'Lissabon', cupPhoto: null });
		expect(repo.getBrew(again, anna)!.cupId).toBe(repo.getBrew(b, anna)!.cupId);
		expect(repo.listCups().map((c) => [c.name, c.used]).sort()).toEqual([['Blaue', 1], ['Grüne', 2]]);
		expect(repo.listAllBrews(ben, { cupId: cup }).map((x) => x.id)).toEqual([a]);
		await repo.saveBrew(anna, 'v60', v60({ productId: kieni, cupId: 9999 }), a);
		expect(repo.getBrew(a, anna)!.cupId).toBeNull();
		await repo.deleteCup(anna, repo.getBrew(b, anna)!.cupId!);
		expect(repo.getBrew(b, anna)).toMatchObject({ cupId: null, cup: null });
		for (const id of [a, b, again]) await repo.deleteBrew(anna, id);
		await repo.deleteCup(anna, cup);
	});
});

describe('Getränk', () => {
	it('bleibt fürs nächste Mal und lässt sich suchen', async () => {
		const values = { dose: 18, yield: 36, time: 28, params: { drink: 'Cappuccino' }, steps: [] };
		const id = await repo.saveBrew(anna, 'espresso', { productId: kieni, values });
		expect(repo.prefill(anna, kieni, 'espresso').values.params.drink).toBe('Cappuccino');
		expect(repo.listBrews(anna, { q: 'cappu' }).map((b) => b.id)).toEqual([id]);
		await repo.deleteBrew(anna, id);
	});
});

describe('Mühlen', () => {
	it('prüfen Schrittweite und Skala', () => {
		repo.saveGrinder({ name: 'Niche', parts: 4, min: 0, max: 50 });
		expect(repo.listGrinders().find((g) => g.name === 'Niche')).toMatchObject({ parts: 4, min: 0, max: 50 });
		expect(() => repo.saveGrinder({ name: 'X', min: 40, max: 10 })).toThrow('kleineren zum grösseren');
		repo.deleteGrinder(repo.listGrinders().find((g) => g.name === 'Niche')!.id);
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
	it('schliesst die Einrichtung ab, ohne Mühlen zu verdoppeln', async () => {
		const settings = (id: number) => sqlite.prepare('SELECT settings FROM users WHERE id = ?').pluck().get(id) as string | null;
		const eva = await accounts.createUser('eva', 'geheimgeheim');
		const before = repo.listGrinders().length;
		expect(settings(eva)).toBeNull();
		accounts.finishSetup(eva, { settings: { theme: 'light', methods: ['chemex'] }, grinder: ' c40 ' });
		expect(JSON.parse(settings(eva)!)).toMatchObject({ theme: 'light', methods: ['chemex'], sound: true });
		expect(repo.listGrinders()).toHaveLength(before);
		accounts.finishSetup(eva, { settings: {}, grinder: 'Neue Mühle' });
		expect(repo.listGrinders()).toHaveLength(before + 1);
		await accounts.deleteUser(eva, anna);
	});
	it('löscht Konto und Brühungen, aber keine Kaffees', async () => {
		const cup = repo.listCups().length ? repo.listCups()[0]!.id : Number(sqlite.prepare("INSERT INTO cups (name, createdAt) VALUES ('Becher', 0)").run().lastInsertRowid);
		sqlite.prepare('INSERT INTO photos (id, userId, cupId, createdAt) VALUES (?, ?, ?, 0)').run(crypto.randomUUID(), ben, cup);
		await accounts.deleteUser(ben, anna);
		expect(sqlite.prepare('SELECT userId FROM photos WHERE cupId = ?').pluck().all(cup)).toEqual([anna]);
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
