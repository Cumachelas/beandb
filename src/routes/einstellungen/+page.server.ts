import { saveSettings } from '#lib/server/accounts.ts';
import { guard } from '#lib/server/action.ts';
import { countPrivate, publishBrews } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ locals }) => ({ hidden: countPrivate(locals.user!.id) });

export const actions = {
	freigeben: async ({ locals }) => {
		const r = await guard(() => { publishBrews(locals.user!.id); });
		return r.ok ? { saved: true } : r.failure;
	},
	speichern: async ({ request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => saveSettings(locals.user!.id, parsePayload(form)));
		return r.ok ? { saved: true } : r.failure;
	}
};
