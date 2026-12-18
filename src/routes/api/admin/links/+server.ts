import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createLink, listLinks } from '#lib/server/db.ts';
import type { CardStyle } from '#lib/types.ts';
import { normalizeHttpUrl, normalizeImageUrl } from '#lib/url.ts';

export const GET: RequestHandler = async () => {
	const links = await listLinks();
	return json({ links });
};

export const POST: RequestHandler = async ({ request }) => {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return json({ error: 'Invalid JSON payload.' }, { status: 400 });
	}

	const url = typeof body.url === 'string' ? normalizeHttpUrl(body.url) : null;
	if (!url) {
		return json({ error: 'A valid http:// or https:// URL is required.' }, { status: 400 });
	}

	const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
	if (!title) {
		return json({ error: 'A link title is required.' }, { status: 400 });
	}

	const subtitle = typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 240) : '';
	const image_url = typeof body.image_url === 'string' ? normalizeImageUrl(body.image_url) : '';
	const card_style: CardStyle = body.card_style === 'featured' ? 'featured' : 'compact';
	const is_active = body.is_active === false ? false : true;

	const link = await createLink({
		title,
		url,
		subtitle,
		image_url,
		card_style,
		is_active
	});

	return json({ link }, { status: 201 });
};
