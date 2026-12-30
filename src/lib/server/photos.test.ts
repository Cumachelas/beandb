import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'beandb-fotos-'));
process.env.DATA_DIR = join(dir, 'data');
process.env.BACKUP_DIR = join(dir, 'backups');
const photos = await import('./photos.ts');
const repo = await import('./repo.ts');
const accounts = await import('./accounts.ts');
const { sqlite } = await import('./db.ts');
const backup = await import('../../../scripts/backup-run.js');
const live = join(dir, 'data', 'photos');
const copies = join(dir, 'backups', 'photos');
afterAll(() => {
	delete process.env.PHOTO_LIMIT_MB;
	sqlite.close();
	rmSync(dir, { recursive: true, force: true });
});

let user = 0, small: Buffer;
const picture = (w: number, h: number) => sharp({ create: { width: w, height: h, channels: 3, background: '#7a4a2a' } }).png().toBuffer();
const old = (path: string) => utimesSync(path, new Date(2020, 0, 1), new Date(2020, 0, 1));
beforeAll(async () => {
	user = await accounts.createFirstUser('Anna', 'geheimgeheim');
	small = await picture(60, 40);
});

describe('Fotos', () => {
	it('speichert zwei Grössen und merkt sich den Platz', async () => {
		const id = await photos.savePhoto(user, await picture(3000, 2000));
		const [large, thumb] = [photos.photoPath(id, false), photos.photoPath(id, true)];
		expect(await sharp(large).metadata()).toMatchObject({ width: 1600, height: 1067, format: 'webp' });
		expect(photos.photoBytes()).toBe(statSync(large).size + statSync(thumb).size);
	});
	it('lehnt zu grosse, riesige und fremde Dateien ab, ohne etwas zu hinterlassen', async () => {
		const before = readdirSync(live).length;
		await expect(photos.savePhoto(user, Buffer.alloc(16_000_000))).rejects.toThrow('zu gross');
		// Gut 1 MB auf der Platte, ausgepackt 300 MB
		const bomb = await picture(10_000, 10_000);
		expect(bomb.length).toBeLessThan(2_000_000);
		await expect(photos.savePhoto(user, bomb)).rejects.toThrow('Bildpunkte');
		await expect(photos.savePhoto(user, Buffer.from('kein Bild'))).rejects.toThrow('Bildformat');
		expect(readdirSync(live)).toHaveLength(before);
	});
	it('nimmt nichts mehr an, wenn der Speicher voll ist', async () => {
		process.env.PHOTO_LIMIT_MB = '0.0001';
		await expect(photos.savePhoto(user, small)).rejects.toThrow('Speicher für Fotos ist voll');
		delete process.env.PHOTO_LIMIT_MB;
	});
	it('behält höchstens 30 Fotos ohne Eintrag, gleichzeitige Uploads eingeschlossen', async () => {
		const ids: string[] = [];
		for (let i = 0; i < 3; i++) ids.push(...(await Promise.all(Array.from({ length: 12 }, () => photos.savePhoto(user, small)))));
		expect(sqlite.prepare('SELECT count(*) FROM photos').pluck().get()).toBe(30);
		expect(readdirSync(live)).toHaveLength(60);
		expect(new Set(ids).size).toBe(36);
	});
	it('räumt Dateien ohne Eintrag weg, aber keine frischen', async () => {
		const kept = await photos.savePhoto(user, small);
		await repo.saveProduct(user, { name: 'Mit Foto', roaster: 'R', photoIds: [kept] });
		const [stale, fresh] = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'].map((id) => photos.photoPath(id, false));
		writeFileSync(stale!, 'x');
		writeFileSync(fresh!, 'x');
		old(stale!);
		old(photos.photoPath(kept, false));
		await photos.cleanupPhotos();
		expect([stale!, fresh!, photos.photoPath(kept, false)].map((p) => existsSync(p))).toEqual([false, true, true]);
	});
	it('zeigt in der Liste das Foto der Brühung, sonst das vom Kaffee, und Tassenfotos allen', async () => {
		const [coffee, brew, cup] = [await photos.savePhoto(user, small), await photos.savePhoto(user, small), await photos.savePhoto(user, small)];
		const productId = await repo.saveProduct(user, { name: 'Bildkaffee', roaster: 'R', photoIds: [coffee] });
		const plain = await repo.saveBrew(user, 'v60', { productId, values: {} });
		const own = await repo.saveBrew(user, 'v60', { productId, values: {}, photoIds: [brew] });
		const cupId = await repo.saveCup(user, { name: 'Mit Bild', photoIds: [cup] });
		const list = new Map(repo.listBrews(user).map((b) => [b.id, b.photo]));
		expect([list.get(plain), list.get(own)]).toEqual([coffee, brew]);
		expect(repo.canSeePhoto(cup, user + 1)).toBe(true);
		await photos.cleanupPhotos(0);
		expect(existsSync(photos.photoPath(cup, true))).toBe(true);
		await repo.deleteCup(user, cupId);
		expect(existsSync(photos.photoPath(cup, true))).toBe(false);
	});
	it('trägt fehlende Grössen nach', async () => {
		const before = photos.photoBytes();
		sqlite.exec('UPDATE photos SET bytes = NULL');
		await photos.cleanupPhotos();
		expect(photos.photoBytes()).toBe(before);
	});
});

describe('Fotos im Backup', () => {
	it('bleiben, solange ein Snapshot sie kennt', async () => {
		const id = await photos.savePhoto(user, small);
		const product = await repo.saveProduct(user, { name: 'Weg damit', roaster: 'R', photoIds: [id] });
		const { target } = await backup.runBackup(sqlite, 'hand');
		const copy = join(copies, `${id}.webp`);
		old(copy);
		await repo.deleteProduct(user, product);
		expect(existsSync(photos.photoPath(id, false))).toBe(false);
		expect(backup.prunePhotos(sqlite)).toBe(0);
		expect(existsSync(copy)).toBe(true);

		// Ist ein Snapshot unlesbar, wird vorsichtshalber nichts gelöscht
		rmSync(target);
		const broken = join(dir, 'backups', 'beandb-2020-01-01.sqlite');
		writeFileSync(broken, 'kaputt');
		expect(backup.prunePhotos(sqlite)).toBe(0);
		rmSync(broken);
		expect(backup.prunePhotos(sqlite)).toBe(1);
		expect(existsSync(copy)).toBe(false);
	});
});
