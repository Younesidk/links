import { env } from 'cloudflare:workers';
import type { CardStyle, LinkItem, Profile, SocialItem } from '#lib/types.ts';
import { sanitizeSocials } from '#lib/url.ts';

interface ProfileRow {
	id: number;
	display_name: string;
	bio: string;
	avatar_url: string;
	socials_json: string;
	updated_at: string;
}

interface LinkRow {
	id: string;
	title: string;
	url: string;
	subtitle: string;
	image_url: string;
	card_style: string;
	sort_order: number;
	is_active: number;
	clicks: number;
	created_at: string;
}

const DEFAULT_PROFILE: Profile = {
	id: 1,
	display_name: 'Personal Hub',
	bio: 'Curated links, builds, and notes.',
	avatar_url: '/previews/avatar.svg',
	socials: [],
	updated_at: new Date().toISOString()
};

function mapProfile(row: ProfileRow | null): Profile {
	if (!row) return DEFAULT_PROFILE;
	let parsedSocials: SocialItem[] = [];
	try {
		parsedSocials = sanitizeSocials(JSON.parse(row.socials_json || '[]'));
	} catch {
		parsedSocials = [];
	}

	return {
		id: row.id,
		display_name: row.display_name,
		bio: row.bio,
		avatar_url: row.avatar_url,
		socials: parsedSocials,
		updated_at: row.updated_at
	};
}

function mapLink(row: LinkRow): LinkItem {
	return {
		id: row.id,
		title: row.title,
		url: row.url,
		subtitle: row.subtitle,
		image_url: row.image_url,
		card_style: row.card_style === 'featured' ? 'featured' : 'compact',
		sort_order: Number(row.sort_order),
		is_active: row.is_active === 1,
		clicks: Number(row.clicks),
		created_at: row.created_at
	};
}

export async function getProfile(): Promise<Profile> {
	const row = await env.DB.prepare(
		'SELECT id, display_name, bio, avatar_url, socials_json, updated_at FROM profile WHERE id = 1'
	).first<ProfileRow>();
	return mapProfile(row);
}

export async function updateProfile(input: {
	display_name: string;
	bio: string;
	avatar_url: string;
	socials: SocialItem[];
}): Promise<Profile> {
	const socialsJson = JSON.stringify(sanitizeSocials(input.socials));
	await env.DB.prepare(
		`INSERT INTO profile (id, display_name, bio, avatar_url, socials_json, updated_at)
		 VALUES (1, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
		 ON CONFLICT(id) DO UPDATE SET
			display_name = excluded.display_name,
			bio = excluded.bio,
			avatar_url = excluded.avatar_url,
			socials_json = excluded.socials_json,
			updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`
	)
		.bind(input.display_name, input.bio, input.avatar_url, socialsJson)
		.run();

	return getProfile();
}

export async function listLinks(options: { activeOnly?: boolean } = {}): Promise<LinkItem[]> {
	const query = options.activeOnly
		? `SELECT id, title, url, subtitle, image_url, card_style, sort_order, is_active, clicks, created_at
		   FROM links
		   WHERE is_active = 1
		   ORDER BY sort_order ASC, created_at ASC`
		: `SELECT id, title, url, subtitle, image_url, card_style, sort_order, is_active, clicks, created_at
		   FROM links
		   ORDER BY sort_order ASC, created_at ASC`;

	const { results } = await env.DB.prepare(query).all<LinkRow>();
	return (results ?? []).map(mapLink);
}

export async function getLinkById(id: string): Promise<LinkItem | null> {
	const row = await env.DB.prepare(
		`SELECT id, title, url, subtitle, image_url, card_style, sort_order, is_active, clicks, created_at
		 FROM links
		 WHERE id = ?`
	)
		.bind(id)
		.first<LinkRow>();
	return row ? mapLink(row) : null;
}

export async function createLink(input: {
	title: string;
	url: string;
	subtitle: string;
	image_url: string;
	card_style: CardStyle;
	is_active?: boolean;
}): Promise<LinkItem> {
	const id = `lnk_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
	const maxRow = await env.DB.prepare(
		'SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM links'
	).first<{ max_order: number }>();
	const nextOrder = Number(maxRow?.max_order ?? -1) + 1;

	await env.DB.prepare(
		`INSERT INTO links (id, title, url, subtitle, image_url, card_style, sort_order, is_active, clicks)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
	)
		.bind(
			id,
			input.title,
			input.url,
			input.subtitle,
			input.image_url,
			input.card_style,
			nextOrder,
			input.is_active === false ? 0 : 1
		)
		.run();

	const created = await getLinkById(id);
	if (!created) {
		throw new Error('Failed to read newly created link');
	}
	return created;
}

export async function updateLink(
	id: string,
	patch: Partial<{
		title: string;
		url: string;
		subtitle: string;
		image_url: string;
		card_style: CardStyle;
		is_active: boolean;
	}>
): Promise<LinkItem | null> {
	const existing = await getLinkById(id);
	if (!existing) return null;

	const title = patch.title !== undefined ? patch.title : existing.title;
	const url = patch.url !== undefined ? patch.url : existing.url;
	const subtitle = patch.subtitle !== undefined ? patch.subtitle : existing.subtitle;
	const image_url = patch.image_url !== undefined ? patch.image_url : existing.image_url;
	const card_style = patch.card_style !== undefined ? patch.card_style : existing.card_style;
	const is_active = patch.is_active !== undefined ? (patch.is_active ? 1 : 0) : existing.is_active ? 1 : 0;

	await env.DB.prepare(
		`UPDATE links
		 SET title = ?, url = ?, subtitle = ?, image_url = ?, card_style = ?, is_active = ?
		 WHERE id = ?`
	)
		.bind(title, url, subtitle, image_url, card_style, is_active, id)
		.run();

	return getLinkById(id);
}

export async function deleteLink(id: string): Promise<boolean> {
	const result = await env.DB.prepare('DELETE FROM links WHERE id = ?').bind(id).run();
	const deleted = (result.meta?.changes ?? 0) > 0;
	if (!deleted) return false;

	const remaining = await listLinks();
	if (remaining.length > 0) {
		const statements = remaining.map((link, index) =>
			env.DB.prepare('UPDATE links SET sort_order = ? WHERE id = ?').bind(index, link.id)
		);
		await env.DB.batch(statements);
	}
	return true;
}

export async function reorderLinks(orderedIds: string[]): Promise<LinkItem[]> {
	const existing = await listLinks();
	const existingIds = new Set(existing.map((link) => link.id));

	const uniqueValid: string[] = [];
	const seen = new Set<string>();
	for (const id of orderedIds) {
		if (existingIds.has(id) && !seen.has(id)) {
			seen.add(id);
			uniqueValid.push(id);
		}
	}

	// Append any links omitted by the client so none are orphaned
	for (const link of existing) {
		if (!seen.has(link.id)) {
			uniqueValid.push(link.id);
		}
	}

	if (uniqueValid.length > 0) {
		const statements = uniqueValid.map((id, index) =>
			env.DB.prepare('UPDATE links SET sort_order = ? WHERE id = ?').bind(index, id)
		);
		await env.DB.batch(statements);
	}

	return listLinks();
}

export async function incrementLinkClick(id: string): Promise<string | null> {
	const row = await env.DB.prepare(
		'UPDATE links SET clicks = clicks + 1 WHERE id = ? AND is_active = 1 RETURNING url'
	)
		.bind(id)
		.first<{ url: string }>();
	return row?.url ?? null;
}
