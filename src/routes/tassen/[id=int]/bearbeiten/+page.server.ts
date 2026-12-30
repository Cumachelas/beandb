import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { getCup, saveCup } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ params }) => {
	const cup = getCup(params.id);
	if (!cup) error(404, 'Tasse nicht gefunden');
	return { cup };
};

export const actions = {
	default: async ({ params, request, locals }) => {
		if (!getCup(params.id)) error(404, 'Tasse nicht gefunden');
		const form = await request.formData();
		const r = await guard(() => saveCup(locals.user!.id, parsePayload(form), params.id));
		if (!r.ok) return r.failure;
		redirect(303, `/tassen/${params.id}`);
	}
};
