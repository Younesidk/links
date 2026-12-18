import type { PageServerLoad } from './$types';
import { getProfile, listLinks } from '#lib/server/db.ts';

export const load: PageServerLoad = async () => {
	const [profile, links] = await Promise.all([getProfile(), listLinks({ activeOnly: true })]);
	return { profile, links };
};
