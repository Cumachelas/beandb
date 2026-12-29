import { error } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { photoPath } from '#lib/server/photos.ts';
import { canSeePhoto } from '#lib/server/repo.ts';

export const GET = async ({ params, url, locals }) => {
	if (!/^[\da-f-]{36}$/.test(params.id) || !canSeePhoto(params.id, locals.user!.id)) error(404, 'Foto nicht gefunden');
	const data = await readFile(photoPath(params.id, url.searchParams.has('klein'))).catch(() => error(404, 'Foto nicht gefunden'));
	return new Response(new Uint8Array(data), {
		headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=31536000, immutable' }
	});
};
