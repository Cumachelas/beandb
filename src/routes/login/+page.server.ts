import { fail, redirect } from '@sveltejs/kit';
import { checkLogin, createSession } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { users } from '#lib/server/schema.ts';

export const load = ({ locals }) => {
	if (locals.user) redirect(303, '/');
	return { noUsers: !db.select({ id: users.id }).from(users).limit(1).get() };
};

export const actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const name = String(form.get('name') ?? '').slice(0, 100);
		const result = await checkLogin(name, String(form.get('password') ?? '').slice(0, 200));
		if (result === 'gesperrt') return fail(429, { name, error: 'Zu viele Versuche. Warte eine Minute.' });
		if (!result) return fail(400, { name, error: 'Name oder Passwort stimmt nicht.' });
		createSession(cookies, url, result);
		const next = url.searchParams.get('weiter') ?? '/';
		// Nur Pfade innerhalb der App
		redirect(303, /^\/(?![/\\])/.test(next) && new URL(next, url).origin === url.origin ? next : '/');
	}
};
