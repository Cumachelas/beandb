import { redirect } from '@sveltejs/kit';
import { newPassword, saveProfile } from '#lib/server/accounts.ts';
import { guard } from '#lib/server/action.ts';
import { changePassword, createSession, endSession, listSessions, revokeOthers, revokeSession } from '#lib/server/auth.ts';
import { InputError } from '#lib/server/validate.ts';

export const load = ({ locals, cookies }) => ({ sessions: listSessions(locals.user!.id, cookies) });

export const actions = {
	profil: async ({ request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => saveProfile(locals.user!.id, form.get('name'), form.get('farbe')));
		return r.ok ? { saved: true } : r.failure;
	},
	passwort: async ({ request, locals, cookies, url }) => {
		const form = await request.formData();
		const r = await guard(async () => {
			const next = newPassword(form.get('neu'));
			if (!(await changePassword(locals.user!.id, String(form.get('alt') ?? '').slice(0, 200), next))) throw new InputError('Das aktuelle Passwort stimmt nicht.');
		});
		if (!r.ok) return r.failure;
		createSession(cookies, url, locals.user!.id, request.headers.get('user-agent'));
		return { saved: true };
	},
	geraet: async ({ request, locals }) => {
		revokeSession(locals.user!.id, String((await request.formData()).get('key')));
		return { saved: true };
	},
	andere: ({ locals, cookies }) => {
		revokeOthers(locals.user!.id, cookies);
		return { saved: true };
	},
	abmelden: ({ cookies }) => {
		endSession(cookies);
		redirect(303, '/login');
	}
};
