import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { deleteLink, updateLink } from '#lib/server/db.ts';
import type { CardStyle } from '#lib/types.ts';
import { normalizeHttpUrl, normalizeImageUrl } from '#lib/url.ts';

export const PATCH: RequestHandler = async ({ params, request }) => {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return json({ error: 'Invalid JSON payload.' }, { status: 400 });
	}

	const patch: Partial<{
		title: string;
		url: string;
		subtitle: string;
		image_url: string;
		card_style: CardStyle;
		is_active: boolean;
	}> = {};

	if (body.url !== undefined) {
		const url = typeof body.url === 'string' ? normalizeHttpUrl(body.url) : null;
		if (!url) {
			return json({ error: 'A valid http:// or https:// URL is required.' }, { status: 400 });
		}
		patch.url = url;
	}

	if (body.title !== undefined) {
		const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
		if (!title) {
			return json({ error: 'Title cannot be empty.' }, { status: 400 });
		}
		patch.title = title;
	}

	if (body.subtitle !== undefined) {
		patch.subtitle = typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 240) : '';
	}

	if (body.image_url !== undefined) {
		patch.image_url = typeof body.image_url === 'string' ? normalizeImageUrl(body.image_url) : '';
	}

	if (body.card_style !== undefined) {
		if (body.card_style !== 'compact' && body.card_style !== 'featured') {
			return json({ error: 'Invalid card_style value.' }, { status: 400 });
		}
		patch.card_style = body.card_style;
	}

	if (body.is_active !== undefined) {
		patch.is_active = Boolean(body.is_active);
	}

	const link = await updateLink(params.id, patch);
	if (!link) {
		return json({ error: 'Link not found.' }, { status: 404 });
	}

	return json({ link });
};

export const DELETE: RequestHandler = async ({ params }) => {
	const removed = await deleteLink(params.id);
	if (!removed) {
		return json({ error: 'Link not found.' }, { status: 404 });
	}
	return json({ deleted: true, id: params.id });
};
