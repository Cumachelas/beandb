import { savePhoto } from '#lib/server/photos.ts';
import { InputError } from '#lib/server/validate.ts';

export const POST = async ({ request, locals }) => {
	const file = (await request.formData()).get('photo');
	if (!(file instanceof File) || !file.size) return Response.json({ error: 'Das Foto ist leer.' }, { status: 400 });
	try {
		return Response.json({ id: await savePhoto(locals.user!.id, Buffer.from(await file.arrayBuffer())) });
	} catch (e) {
		if (e instanceof InputError) return Response.json({ error: e.message }, { status: 422 });
		console.error('Foto nicht verarbeitet:', e);
		return Response.json({ error: 'Das Foto konnte nicht gespeichert werden.' }, { status: 500 });
	}
};
