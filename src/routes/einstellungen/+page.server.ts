import { saveSettings } from '#lib/server/accounts.ts';
import { guard } from '#lib/server/action.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => saveSettings(locals.user!.id, parsePayload(form)));
		return r.ok ? { saved: true } : r.failure;
	}
};
