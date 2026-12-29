import { guard } from '#lib/server/action.ts';
import { deleteGrinder, listGrinders, saveGrinder } from '#lib/server/repo.ts';

export const load = () => ({ grinders: listGrinders() });

export const actions = {
	speichern: async ({ request }) => {
		const form = await request.formData();
		const r = await guard(() => saveGrinder(form.get('name'), Number(form.get('id')) || undefined));
		return r.ok ? { saved: true } : r.failure;
	},
	loeschen: async ({ request }) => {
		const form = await request.formData();
		const r = await guard(() => deleteGrinder(Number(form.get('id'))));
		return r.ok ? { saved: true } : r.failure;
	}
};
