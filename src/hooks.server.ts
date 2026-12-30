import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { redirect } from '@sveltejs/kit';
import { hasUsers } from '#lib/server/accounts.ts';
import { readSession } from '#lib/server/auth.ts';
import { nightly } from '#lib/server/backup.ts';
import { sqlite } from '#lib/server/db.ts';

export const init: ServerInit = () => {
	if (process.env.NODE_ENV !== 'production') return;
	void nightly();
	setInterval(nightly, 15 * 60_000).unref();
	// Nach den letzten Anfragen sauber schliessen, dann ist die Datenbank eine einzelne vollständige Datei
	process.on('sveltekit:shutdown', () => {
		sqlite.pragma('optimize');
		sqlite.close();
	});
};

const PUBLIC = new Set(['/login', '/einrichten', '/healthz']);

export const handle: Handle = async ({ event, resolve }) => {
	const user = readSession(event.cookies, event.url, event.request.headers.get('user-agent'));
	event.locals.user = user;
	if (!user && !PUBLIC.has(event.url.pathname)) {
		if (event.url.pathname.startsWith('/api/')) return new Response('Nicht angemeldet', { status: 401 });
		if (!hasUsers()) redirect(303, '/einrichten');
		const back = event.request.method === 'GET' ? event.url.pathname + event.url.search : '/';
		redirect(303, back === '/' ? '/login' : `/login?weiter=${encodeURIComponent(back)}`);
	}
	// Beim ersten Anmelden kommt zuerst die Einrichtung
	if (user?.isNew && event.request.method === 'GET' && !PUBLIC.has(event.url.pathname)) redirect(303, '/einrichten');
	const theme = user?.settings.theme ?? 'dark';
	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%beandb.theme%', theme).replace('%beandb.dark%', theme === 'light' ? '' : 'dark')
	});
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('referrer-policy', 'same-origin');
	response.headers.set('cross-origin-opener-policy', 'same-origin');
	response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
	return response;
};
