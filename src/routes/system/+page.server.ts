import { error, fail } from '@sveltejs/kit';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { version } from '../../../package.json';
import { DATA_DIR } from '../../../scripts/open-db.js';
import { backupNow, backupStatus, storage, tidy } from '#lib/server/backup.ts';
import { sqlite } from '#lib/server/db.ts';

export const load = async ({ locals }) => {
	if (!locals.user?.isAdmin) error(403, 'Nur für Verwalter');
	const count = (table: string) => sqlite.prepare(`SELECT count(*) FROM ${table}`).pluck().get() as number;
	return {
		version, since: Date.now() - process.uptime() * 1000, memory: process.memoryUsage().rss, node: process.version,
		dbSize: statSync(join(DATA_DIR, 'beandb.sqlite')).size, brews: count('brews'), products: count('products'), photos: count('photos'), backup: backupStatus(), storage: await storage()
	};
};

export const actions = {
	aufraeumen: async ({ locals }) => {
		if (!locals.user?.isAdmin) error(403, 'Nur für Verwalter');
		return { removed: await tidy() };
	},
	sichern: async ({ locals }) => {
		if (!locals.user?.isAdmin) error(403, 'Nur für Verwalter');
		return (await backupNow()) ? { saved: true } : fail(500, { error: 'Das Backup ist gescheitert. Der Grund steht unten.' });
	}
};
