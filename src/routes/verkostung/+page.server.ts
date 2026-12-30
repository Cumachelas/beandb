import { redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { listProducts } from '#lib/server/repo.ts';
import { createTasting, listTastings } from '#lib/server/tasting.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ locals }) => ({
	tastings: listTastings(locals.user!.id),
	// Offene Packungen zuerst, die stehen in der Küche
	products: listProducts(locals.user!.id).sort((a, b) => Number(!!b.bag) - Number(!!a.bag)).map((p) => ({ id: p.id, name: p.name, roaster: p.roaster, open: !!p.bag }))
});

export const actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => createTasting(locals.user!.id, parsePayload(form)));
		if (!r.ok) return r.failure;
		redirect(303, `/verkostung/${r.value}?einschenken`);
	}
};
