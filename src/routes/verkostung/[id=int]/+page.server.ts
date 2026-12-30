import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { deleteTasting, getTasting, revealTasting } from '#lib/server/tasting.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ params, url, locals }) => {
	const pour = url.searchParams.has('einschenken');
	const tasting = getTasting(locals.user!.id, params.id, pour);
	if (!tasting) error(404, 'Verkostung nicht gefunden');
	return { tasting, pour: pour && !tasting.revealed };
};

export const actions = {
	aufloesen: async ({ params, request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => revealTasting(locals.user!.id, params.id, parsePayload(form)));
		return r.ok ? { saved: true } : r.failure;
	},
	loeschen: async ({ params, locals }) => {
		deleteTasting(locals.user!.id, params.id);
		redirect(303, '/verkostung');
	}
};
