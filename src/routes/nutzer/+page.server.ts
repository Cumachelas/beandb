import { error } from '@sveltejs/kit';
import { createUser, deleteUser, listUsers, resetPassword, setAdmin } from '#lib/server/accounts.ts';
import { guard } from '#lib/server/action.ts';
import { InputError } from '#lib/server/validate.ts';

function admin(locals: App.Locals) {
	if (!locals.user?.isAdmin) error(403, 'Nur für Verwalter');
	return locals.user;
}

export const load = ({ locals }) => {
	admin(locals);
	return { users: listUsers() };
};

const target = (form: FormData) => {
	const id = Number(form.get('id'));
	if (!listUsers().some((u) => u.id === id)) throw new InputError('Den Nutzer gibt es nicht mehr.');
	return id;
};

export const actions = {
	anlegen: async ({ request, locals }) => {
		admin(locals);
		const form = await request.formData();
		const r = await guard(() => createUser(form.get('name'), form.get('passwort'), form.get('verwalter') === 'on'));
		return r.ok ? { saved: true } : r.failure;
	},
	passwort: async ({ request, locals }) => {
		admin(locals);
		const form = await request.formData();
		const r = await guard(() => resetPassword(target(form), form.get('passwort')));
		return r.ok ? { saved: true } : r.failure;
	},
	rolle: async ({ request, locals }) => {
		admin(locals);
		const form = await request.formData();
		const r = await guard(() => setAdmin(target(form), form.get('verwalter') === '1'));
		return r.ok ? { saved: true } : r.failure;
	},
	loeschen: async ({ request, locals }) => {
		const me = admin(locals);
		const form = await request.formData();
		const r = await guard(() => {
			const id = target(form);
			const name = listUsers().find((u) => u.id === id)!.name;
			if (String(form.get('name') ?? '').trim().toLowerCase() !== name) throw new InputError('Der Name stimmt nicht überein.');
			return deleteUser(id, me.id);
		});
		return r.ok ? { saved: true } : r.failure;
	}
};
