import { guard } from '#lib/server/action.ts';
import { deleteWater, listWaters, saveWater } from '#lib/server/water.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = () => ({ waters: listWaters() });

export const actions = {
	speichern: async ({ request }) => {
		const form = await request.formData();
		const r = await guard(() => saveWater(parsePayload(form), Number(form.get('id')) || undefined));
		return r.ok ? { saved: true } : r.failure;
	},
	loeschen: async ({ request }) => {
		deleteWater(Number((await request.formData()).get('id')));
		return { saved: true };
	}
};
