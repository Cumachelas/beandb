import { redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { saveRoaster } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => saveRoaster(locals.user!.id, parsePayload(form)));
		if (!r.ok) return r.failure;
		redirect(303, `/hersteller/${r.value}`);
	}
};
