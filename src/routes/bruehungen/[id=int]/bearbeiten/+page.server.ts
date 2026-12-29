import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { getBrew, listGrinders, pickValues, saveBrew } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ params, locals }) => {
	const brew = getBrew(params.id, locals.user!.id);
	if (!brew) error(404, 'Brühung nicht gefunden');
	return { brew, values: pickValues(brew), grinders: listGrinders() };
};

export const actions = {
	default: async ({ params, request, locals }) => {
		const brew = getBrew(params.id, locals.user!.id);
		if (!brew) error(404, 'Brühung nicht gefunden');
		const form = await request.formData();
		const r = await guard(() => saveBrew(locals.user!.id, brew.method, parsePayload(form), brew.id));
		if (!r.ok) return r.failure;
		redirect(303, `/bruehungen/${brew.id}`);
	}
};
