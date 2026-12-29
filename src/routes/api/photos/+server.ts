import { savePhoto } from '#lib/server/photos.ts';

export const POST = async ({ request, locals }) => {
	const file = (await request.formData()).get('photo');
	if (!(file instanceof File) || !file.size) return new Response('Kein Foto', { status: 400 });
	const data = Buffer.from(await file.arrayBuffer());
	try {
		return Response.json({ id: await savePhoto(locals.user!.id, data) });
	} catch (e) {
		console.error('Foto nicht verarbeitet:', e);
		// sharp meldet unlesbare Bilder als „Input …“, alles andere ist ein Serverproblem
		return new Response('Foto nicht verarbeitet', { status: /^Input|unsupported|corrupt|heif/i.test((e as Error).message) ? 415 : 500 });
	}
};
