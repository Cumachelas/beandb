import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { deleteRoaster, getRoaster, listProducts } from '#lib/server/repo.ts';

export const load = ({ params, locals }) => {
	const roaster = getRoaster(params.id);
	if (!roaster) error(404, 'Hersteller nicht gefunden');
	return { roaster, products: listProducts(locals.user!.id).filter((p) => p.roasterId === roaster.id) };
};

export const actions = {
	loeschen: async ({ params, locals }) => {
		const r = await guard(() => deleteRoaster(locals.user!.id, params.id));
		if (!r.ok) return r.failure;
		redirect(303, '/hersteller');
	}
};
