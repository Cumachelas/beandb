import { fail, redirect } from '@sveltejs/kit';
import { MIN_PASSWORD } from '../../../scripts/password.js';
import { changePassword, createSession, endSession } from '#lib/server/auth.ts';

export const actions = {
	passwort: async ({ request, locals, cookies, url }) => {
		const form = await request.formData();
		const next = String(form.get('neu') ?? '').slice(0, 200);
		if (next.length < MIN_PASSWORD) return fail(400, { error: `Das neue Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.` });
		if (!(await changePassword(locals.user!.id, String(form.get('alt') ?? '').slice(0, 200), next))) return fail(400, { error: 'Das aktuelle Passwort stimmt nicht.' });
		createSession(cookies, url, locals.user!.id);
		return { done: true };
	},
	abmelden: ({ cookies }) => {
		endSession(cookies);
		redirect(303, '/login');
	}
};
