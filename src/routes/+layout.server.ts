import { backupStatus } from '#lib/server/backup.ts';
import { listCares } from '#lib/server/care.ts';

export const load = ({ locals }) => {
	const { user } = locals;
	if (!user) return { user, due: 0, backupBad: false };
	const { failed, late } = user.isAdmin ? backupStatus() : { failed: null, late: false };
	return { user, due: listCares().filter((c) => c.state.due).length, backupBad: !!failed || late };
};
