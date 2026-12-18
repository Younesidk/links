import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getProfile, updateProfile } from '#lib/server/db.ts';
import { normalizeImageUrl, sanitizeSocials } from '#lib/url.ts';

export const GET: RequestHandler = async () => {
	const profile = await getProfile();
	return json({ profile });
};

export const PUT: RequestHandler = async ({ request }) => {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return json({ error: 'Invalid JSON payload.' }, { status: 400 });
	}

	const display_name =
		typeof body.display_name === 'string' ? body.display_name.trim().slice(0, 80) : '';
	if (!display_name) {
		return json({ error: 'Display name is required.' }, { status: 400 });
	}

	const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 280) : '';
	const avatar_url =
		typeof body.avatar_url === 'string' ? normalizeImageUrl(body.avatar_url) : '';
	const socials = sanitizeSocials(body.socials);

	const profile = await updateProfile({
		display_name,
		bio,
		avatar_url,
		socials
	});

	return json({ profile });
};
