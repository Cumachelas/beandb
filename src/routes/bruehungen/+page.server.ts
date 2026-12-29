import { listBrews } from '#lib/server/repo.ts';

export const load = ({ locals }) => ({ brews: listBrews(locals.user!.id) });
