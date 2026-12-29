import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { getRoaster, saveRoaster } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ params }) => {
	const roaster = getRoaster(params.id);
	if (!roaster) error(404, 'Hersteller nicht gefunden');
	return { roaster };
};

export const actions = {
	default: async ({ params, request, locals }) => {
		if (!getRoaster(params.id)) error(404, 'Hersteller nicht gefunden');
		const form = await request.formData();
		const r = await guard(() => saveRoaster(locals.user!.id, parsePayload(form), params.id));
		if (!r.ok) return r.failure;
		redirect(303, `/hersteller/${params.id}`);
	}
};
