import { backupStatus } from '#lib/server/backup.ts';
import { listCares } from '#lib/server/care.ts';

export const load = ({ locals }) => {
	const { failed, late } = backupStatus();
	return { due: listCares().filter((c) => c.state.due).length, backupBad: !!locals.user?.isAdmin && (!!failed || late) };
};
