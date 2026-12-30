import { guard } from '#lib/server/action.ts';
import { deleteCare, doneCare, listCares, saveCare, undoCare } from '#lib/server/care.ts';
import { listBrewers, listGrinders } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = () => ({
	cares: listCares(),
	gear: [
		...listGrinders().map((g) => ({ key: `m${g.id}`, id: g.id, name: g.name, method: null })),
		...listBrewers().map((b) => ({ key: `g${b.id}`, id: b.id, name: b.name, method: b.method }))
	]
});

export const actions = {
	speichern: async ({ request }) => {
		const form = await request.formData();
		const r = await guard(() => saveCare(parsePayload(form), Number(form.get('id')) || undefined));
		return r.ok ? { saved: true } : r.failure;
	},
	erledigt: async ({ request, locals }) => {
		const id = Number((await request.formData()).get('id'));
		const r = await guard(() => doneCare(locals.user!.id, id));
		return r.ok ? { saved: true } : r.failure;
	},
	zurueck: async ({ request }) => {
		undoCare(Number((await request.formData()).get('id')));
		return { saved: true };
	},
	loeschen: async ({ request }) => {
		deleteCare(Number((await request.formData()).get('id')));
		return { saved: true };
	}
};
