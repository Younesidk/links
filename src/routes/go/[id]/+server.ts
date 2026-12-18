import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { incrementLinkClick } from '#lib/server/db.ts';

export const GET: RequestHandler = async ({ params }) => {
	const targetUrl = await incrementLinkClick(params.id);
	if (!targetUrl) {
		error(404, 'Link not found');
	}

	return new Response(null, {
		status: 302,
		headers: {
			location: targetUrl,
			'cache-control': 'no-store'
		}
	});
};
