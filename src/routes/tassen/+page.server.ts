import { listCups } from '#lib/server/repo.ts';

export const load = () => ({ cups: listCups() });
