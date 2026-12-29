import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { redirect } from '@sveltejs/kit';
import { backupDue, runBackup } from '../scripts/backup-run.js';
import { readSession } from '#lib/server/auth.ts';
import { sqlite } from '#lib/server/db.ts';
import { cleanupPhotos } from '#lib/server/photos.ts';

async function nightly() {
	try {
		if (!backupDue()) return;
		const { target } = await runBackup(sqlite);
		await cleanupPhotos();
		console.log(`Backup geschrieben: ${target}`);
	} catch (e) {
		console.error('Backup fehlgeschlagen:', e);
	}
}

export const init: ServerInit = () => {
	if (process.env.NODE_ENV !== 'production') return;
	void nightly();
	setInterval(nightly, 15 * 60_000).unref();
};

const PUBLIC = new Set(['/login', '/healthz']);

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = readSession(event.cookies, event.url, event.request.headers.get('user-agent'));
	if (!event.locals.user && !PUBLIC.has(event.url.pathname)) {
		if (event.url.pathname.startsWith('/api/')) return new Response('Nicht angemeldet', { status: 401 });
		const back = event.request.method === 'GET' ? event.url.pathname + event.url.search : '/';
		redirect(303, back === '/' ? '/login' : `/login?weiter=${encodeURIComponent(back)}`);
	}
	const theme = event.locals.user?.settings.theme ?? 'dark';
	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%beandb.theme%', theme).replace('%beandb.dark%', theme === 'light' ? '' : 'dark')
	});
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('referrer-policy', 'same-origin');
	return response;
};
