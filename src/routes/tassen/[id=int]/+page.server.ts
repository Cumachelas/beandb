import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { deleteCup, getCup, listAllBrews } from '#lib/server/repo.ts';

export const load = ({ params, locals }) => {
	const cup = getCup(params.id);
	if (!cup) error(404, 'Tasse nicht gefunden');
	return { cup, userId: locals.user!.id, brews: listAllBrews(locals.user!.id, { cupId: cup.id, limit: 20 }) };
};

export const actions = {
	loeschen: async ({ params, locals }) => {
		const r = await guard(() => deleteCup(locals.user!.id, params.id));
		if (!r.ok) return r.failure;
		redirect(303, '/tassen');
	}
};
