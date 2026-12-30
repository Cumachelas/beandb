import { readShop } from '#lib/shop.ts';
import { fetchPublic } from '#lib/server/fetch-public.ts';
import { savePhoto } from '#lib/server/photos.ts';
import { InputError, website } from '#lib/server/validate.ts';

/** Anfragen je Nutzer: Der Server soll niemandem fremde Seiten im Sekundentakt abrufen */
const recent = new Map<number, number[]>();
function tooMany(userId: number) {
	const list = (recent.get(userId) ?? []).filter((t) => t > Date.now() - 60_000);
	if (list.length >= 10) return true;
	recent.set(userId, [...list, Date.now()]);
	return false;
}

export const POST = async ({ request, locals }) => {
	const userId = locals.user!.id;
	try {
		const url = website(((await request.json().catch(() => null)) as { url?: unknown } | null)?.url, 'Link');
		if (!url) throw new InputError('Der Link fehlt.');
		if (tooMany(userId)) throw new InputError('Zu viele Abfragen. Warte eine Minute.');
		const page = await fetchPublic(url);
		if (!/html/i.test(page.type)) throw new InputError('Das ist keine Shop-Seite.');
		const found = readShop(page.body.toString(/iso-8859-1|windows-1252/i.test(page.type) ? 'latin1' : 'utf8'), page.url);
		if (!found?.name) throw new InputError('Auf der Seite steht kein Kaffee, den beandb lesen kann.');
		const { image, ...coffee } = found;
		let photoId: string | null = null;
		if (image) {
			try {
				photoId = await savePhoto(userId, (await fetchPublic(image, { max: 12_000_000, accept: 'image/avif,image/webp,image/*' })).body);
			} catch { /* ohne Bild ist der Rest trotzdem nützlich */ }
		}
		return Response.json({ url: page.url, photoId, coffee });
	} catch (e) {
		if (e instanceof InputError) return Response.json({ error: e.message }, { status: 400 });
		throw e;
	}
};
