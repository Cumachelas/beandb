import { error, redirect } from '@sveltejs/kit';
import { deleteBrew, getBrew } from '#lib/server/repo.ts';

export const load = ({ params, locals }) => {
	const brew = getBrew(params.id, locals.user!.id);
	if (!brew) error(404, 'Brühung nicht gefunden');
	return { brew };
};

export const actions = {
	loeschen: async ({ params, locals }) => {
		await deleteBrew(locals.user!.id, params.id);
		redirect(303, '/bruehungen');
	}
};
