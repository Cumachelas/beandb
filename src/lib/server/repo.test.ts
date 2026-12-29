import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Echte Datenbank in einem Wegwerf-Ordner, mit allen Migrationen
const dir = mkdtempSync(join(tmpdir(), 'beandb-test-'));
process.env.DATA_DIR = dir;
const repo = await import('./repo.ts');
const accounts = await import('./accounts.ts');
const { sqlite } = await import('./db.ts');
afterAll(() => {
	sqlite.close();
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
