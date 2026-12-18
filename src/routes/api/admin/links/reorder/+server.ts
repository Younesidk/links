import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { reorderLinks } from '#lib/server/db.ts';

export const POST: RequestHandler = async ({ request }) => {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return json({ error: 'Invalid JSON payload.' }, { status: 400 });
	}

	if (!Array.isArray(body.orderedIds) || !body.orderedIds.every((id) => typeof id === 'string')) {
		return json({ error: 'orderedIds must be an array of link IDs.' }, { status: 400 });
	}

	const links = await reorderLinks(body.orderedIds);
	return json({ links });
};
