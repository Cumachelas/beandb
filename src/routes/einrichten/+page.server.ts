import { error, redirect } from '@sveltejs/kit';
import { createFirstUser, createUser, finishSetup, hasUsers, listUsers } from '#lib/server/accounts.ts';
import { guard } from '#lib/server/action.ts';
import { createSession } from '#lib/server/auth.ts';
import { listGrinders } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ locals, url }) => {
	const { user } = locals;
	if (!user) {
		if (hasUsers()) redirect(303, '/login');
		return { origin: url.origin, people: [], hasGrinder: false };
	}
	if (!user.isNew) redirect(303, '/');
	return {
		origin: url.origin,
		people: user.isAdmin ? listUsers().filter((u) => u.id !== user.id).map((u) => ({ id: u.id, name: u.name, color: u.color })) : [],
		hasGrinder: listGrinders().length > 0
	};
};

export const actions = {
	konto: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const r = await guard(() => createFirstUser(form.get('name'), form.get('passwort')));
		if (!r.ok) return r.failure;
		createSession(cookies, url, r.value, request.headers.get('user-agent'));
		return { saved: true };
	},
	person: async ({ request, locals }) => {
		if (!locals.user?.isAdmin) error(403, 'Nur für Verwalter');
		const form = await request.formData();
		const r = await guard(() => createUser(form.get('name'), form.get('passwort')));
		return r.ok ? { saved: true } : r.failure;
	},
	fertig: async ({ request, locals }) => {
		const { user } = locals;
		if (!user) redirect(303, '/login');
		const form = await request.formData();
		const r = await guard(() => finishSetup(user.id, parsePayload(form)));
		if (!r.ok) return r.failure;
		redirect(303, '/');
	}
};
