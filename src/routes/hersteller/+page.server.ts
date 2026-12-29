import { listRoasters } from '#lib/server/repo.ts';

export const load = () => ({ roasters: listRoasters() });
