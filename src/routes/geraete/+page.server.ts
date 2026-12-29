import { guard } from '#lib/server/action.ts';
import { deleteBrewer, deleteGrinder, listBrewers, listGrinders, saveBrewer, saveGrinder } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = () => ({ grinders: listGrinders(), brewers: listBrewers() });

export const actions = {
	speichern: async ({ request }) => {
		const form = await request.formData();
		const id = Number(form.get('id')) || undefined;
		const r = await guard(() => { form.get('art') === 'muehle' ? saveGrinder(parsePayload(form), id) : saveBrewer(parsePayload(form), id); });
		return r.ok ? { saved: true } : r.failure;
	},
	loeschen: async ({ request }) => {
		const form = await request.formData();
		const id = Number(form.get('id'));
		const r = await guard(() => { form.get('art') === 'muehle' ? deleteGrinder(id) : deleteBrewer(id); });
		return r.ok ? { saved: true } : r.failure;
	}
};
