import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { fetchLinkMetadata } from '#lib/server/meta.ts';

export const POST: RequestHandler = async ({ request }) => {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return json({ error: 'Invalid JSON payload.' }, { status: 400 });
	}

	const url = typeof body.url === 'string' ? body.url.trim() : '';
	if (!url) {
		return json({ error: 'Paste a URL to fetch its preview.' }, { status: 400 });
	}

	try {
		const meta = await fetchLinkMetadata(url);
		return json({ meta });
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Unable to fetch URL metadata.';
		return json({ error: message }, { status: 400 });
	}
};
