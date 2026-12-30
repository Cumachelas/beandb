import { redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { getRoaster, listRoasters, saveProduct } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

/** Über „Teilen“ am Handy kommt der Link je nach App als Adresse oder mitten im Text */
function sharedLink(url: URL) {
	const text = ['link', 'text', 'titel'].map((k) => url.searchParams.get(k) ?? '').join(' ');
	return /https?:\/\/[^\s<>"]+/i.exec(text)?.[0].slice(0, 500) ?? '';
}

export const load = ({ url }) => {
	const id = Number(url.searchParams.get('hersteller'));
	return {
		roasters: listRoasters().map((r) => r.name),
		roaster: id ? getRoaster(id)?.name : undefined,
		link: sharedLink(url),
		thenBrew: url.searchParams.has('bruehen')
	};
};

export const actions = {
	default: async ({ request, locals, url }) => {
		const form = await request.formData();
		const r = await guard(() => saveProduct(locals.user!.id, parsePayload(form)));
		if (!r.ok) return r.failure;
		redirect(303, url.searchParams.has('bruehen') ? `/bruehen?produkt=${r.value}` : `/produkte/${r.value}`);
	}
};
