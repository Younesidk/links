import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getProfile, listLinks } from '#lib/server/db.ts';

export const GET: RequestHandler = async () => {
	const [profile, links] = await Promise.all([getProfile(), listLinks({ activeOnly: true })]);
	return json({ profile, links });
};
