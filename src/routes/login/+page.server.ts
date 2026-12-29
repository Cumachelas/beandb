import { fail, redirect } from '@sveltejs/kit';
import { createFirstUser, hasUsers } from '#lib/server/accounts.ts';
import { guard } from '#lib/server/action.ts';
import { checkLogin, createSession } from '#lib/server/auth.ts';

export const load = ({ locals }) => {
	if (locals.user) redirect(303, '/');
	return { setup: !hasUsers() };
};

export const actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const name = String(form.get('name') ?? '').slice(0, 100);
		const password = String(form.get('password') ?? '');
		const agent = request.headers.get('user-agent');
		if (!hasUsers()) {
			const r = await guard(() => createFirstUser(name, password));
			if (!r.ok) return fail(400, { name, error: r.failure.data.error });
			createSession(cookies, url, r.value, agent);
			redirect(303, '/');
		}
		const result = await checkLogin(name, password.slice(0, 200));
		if (result === 'gesperrt') return fail(429, { name, error: 'Zu viele Versuche. Warte eine Minute.' });
		if (!result) return fail(400, { name, error: 'Name oder Passwort stimmt nicht.' });
		createSession(cookies, url, result, agent);
		const next = url.searchParams.get('weiter') ?? '/';
		// Nur Pfade innerhalb der App
		redirect(303, /^\/(?![/\\])/.test(next) && new URL(next, url).origin === url.origin ? next : '/');
	}
};
