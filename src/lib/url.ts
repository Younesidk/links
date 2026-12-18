import type { SocialItem, SocialPlatform } from './types';

const ALLOWED_PLATFORMS = new Set<SocialPlatform>([
	'github',
	'x',
	'linkedin',
	'mail',
	'globe',
	'youtube',
	'mastodon'
]);

export function normalizeHttpUrl(raw: string): string | null {
	const trimmed = raw.trim();
	if (!trimmed) return null;

	const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

	try {
		const parsed = new URL(withProtocol);
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
			return null;
		}
		if (!parsed.hostname || !parsed.hostname.includes('.')) {
			return null;
		}
		return parsed.toString();
	} catch {
		return null;
	}
}

export function normalizeSocialUrl(raw: string): string | null {
	const trimmed = raw.trim();
	if (!trimmed) return null;
	if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) {
		return trimmed;
	}
	return normalizeHttpUrl(trimmed);
}

export function normalizeImageUrl(raw: string): string {
	const trimmed = raw.trim();
	if (!trimmed) return '';
	if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
		return trimmed;
	}
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
			return parsed.toString();
		}
	} catch {
		// Fall through to empty string
	}
	return '';
}

export function formatDomain(rawUrl: string): string {
	try {
		const parsed = new URL(rawUrl);
		return parsed.hostname.replace(/^www\./i, '').toLowerCase();
	} catch {
		return rawUrl.replace(/^https?:\/\//i, '').split('/')[0] ?? '';
	}
}

export function getMonogram(title: string, url: string): string {
	const clean = title.trim();
	if (clean) {
		const words = clean.split(/\s+/).filter(Boolean);
		if (words.length >= 2) {
			return `${words[0][0]}${words[1][0]}`.toUpperCase();
		}
		return clean.slice(0, 2).toUpperCase();
	}
	const domain = formatDomain(url);
	return (domain.slice(0, 2) || 'LN').toUpperCase();
}

export function sanitizeSocials(input: unknown): SocialItem[] {
	if (!Array.isArray(input)) return [];
	const items: SocialItem[] = [];
	for (const entry of input) {
		if (!entry || typeof entry !== 'object') continue;
		const candidate = entry as Record<string, unknown>;
		const platform =
			typeof candidate.platform === 'string' &&
			ALLOWED_PLATFORMS.has(candidate.platform as SocialPlatform)
				? (candidate.platform as SocialPlatform)
				: 'globe';
		const url = typeof candidate.url === 'string' ? normalizeSocialUrl(candidate.url) : null;
		if (!url) continue;
		const label =
			typeof candidate.label === 'string' && candidate.label.trim()
				? candidate.label.trim().slice(0, 40)
				: platform;
		items.push({ platform, label, url });
		if (items.length >= 8) break;
	}
	return items;
}
