import { bagLeft, runsLow } from '#lib/coffee.ts';
import { guard } from '#lib/server/action.ts';
import { doneCare, listCares } from '#lib/server/care.ts';
import { getProductUrl, listBrews, listGrinders, listProducts } from '#lib/server/repo.ts';

export const load = ({ locals }) => {
	const userId = locals.user!.id;
	const products = listProducts(userId);

	// Die letzten drei verschiedenen Paare aus Kaffee und Methode
	const seen = new Set<string>();
	const again = listBrews(userId, { limit: 60 }).filter((b) => {
		const key = `${b.productId}-${b.method}`;
		return !seen.has(key) && seen.add(key);
	}).slice(0, 3);

	const open = products.filter((p) => p.bag?.openedAt).sort((a, b) => (b.lastBrewed ?? b.bag!.openedAt!) - (a.lastBrewed ?? a.bag!.openedAt!));
	return {
		again,
		open: open.slice(0, 10),
		due: listCares().filter((c) => c.state.due).slice(0, 3).map((c) => ({ id: c.id, name: c.name, gear: c.gear, label: c.state.label })),
		low: open.filter((p) => runsLow(p.bag!)).map((p) => ({ id: p.id, name: p.name, left: Math.round(bagLeft(p.bag!) ?? 0), url: getProductUrl(p.id) })),
		setup: { product: products[0]?.id ?? null, gear: listGrinders().length > 0 }
	};
};

export const actions = {
	erledigt: async ({ request, locals }) => {
		const id = Number((await request.formData()).get('id'));
		const r = await guard(() => doneCare(locals.user!.id, id));
		return r.ok ? { saved: true } : r.failure;
	}
};
