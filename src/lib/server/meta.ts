import type { FetchedMeta } from '#lib/types.ts';
import { formatDomain, normalizeHttpUrl } from '#lib/url.ts';

const MAX_HTML_BYTES = 262_144;
const FETCH_TIMEOUT_MS = 5_500;

function isPrivateHost(hostname: string): boolean {
	const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
	if (
		lower === 'localhost' ||
		lower.endsWith('.local') ||
		lower.endsWith('.internal') ||
		lower === '::1'
	) {
		return true;
	}
	if (/^127\./.test(lower) || /^10\./.test(lower) || /^0\./.test(lower)) {
		return true;
	}
	if (/^169\.254\./.test(lower) || /^192\.168\./.test(lower)) {
		return true;
	}
	const match172 = /^172\.(\d+)\./.exec(lower);
	if (match172) {
		const second = Number(match172[1]);
		if (second >= 16 && second <= 31) return true;
	}
	if (/^(fc|fd|fe80)/i.test(lower)) {
		return true;
	}
	return false;
}

function decodeHtmlEntities(input: string): string {
	return input
		.replace(/&amp;/gi, '&')
		.replace(/&quot;/gi, '"')
		.replace(/&#39;|&apos;/gi, "'")
		.replace(/&lt;/gi, '<')
		.replace(/&gt;/gi, '>')
		.replace(/&#(\d+);/g, (_m, code) => {
			const num = Number(code);
			return Number.isFinite(num) ? String.fromCodePoint(num) : '';
		})
		.replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
			const num = parseInt(hex, 16);
			return Number.isFinite(num) ? String.fromCodePoint(num) : '';
		})
		.replace(/\s+/g, ' ')
		.trim();
}

function parseAttributes(tag: string): Record<string, string> {
	const attrs: Record<string, string> = {};
	const regex = /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
	let match: RegExpExecArray | null;
	while ((match = regex.exec(tag)) !== null) {
		const key = match[1].toLowerCase();
		const value = match[2] ?? match[3] ?? match[4] ?? '';
		attrs[key] = decodeHtmlEntities(value);
	}
	return attrs;
}

function resolveUrl(candidate: string | undefined, baseUrl: string): string {
	if (!candidate) return '';
	try {
		const resolved = new URL(candidate, baseUrl);
		if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
			return resolved.toString();
		}
	} catch {
		// Ignore malformed relative URLs
	}
	return '';
}

async function readLimitedText(response: Response): Promise<string> {
	if (!response.body) return '';
	const reader = response.body.getReader();
	const decoder = new TextDecoder('utf-8', { fatal: false });
	let totalBytes = 0;
	let html = '';

	try {
		while (totalBytes < MAX_HTML_BYTES) {
			const { done, value } = await reader.read();
			if (done || !value) break;
			totalBytes += value.byteLength;
			html += decoder.decode(value, { stream: true });
			if (/<\/head>/i.test(html)) {
				break;
			}
		}
	} finally {
		reader.cancel().catch(() => {});
	}

	return html + decoder.decode();
}

export async function fetchLinkMetadata(rawUrl: string): Promise<FetchedMeta> {
	const normalized = normalizeHttpUrl(rawUrl);
	if (!normalized) {
		throw new Error('Enter a valid http:// or https:// URL.');
	}

	const parsed = new URL(normalized);
	if (isPrivateHost(parsed.hostname)) {
		throw new Error('Private or local network URLs cannot be fetched.');
	}

	const domain = formatDomain(normalized);
	const fallbackFavicon = `${parsed.origin}/favicon.ico`;

	try {
		const response = await fetch(normalized, {
			method: 'GET',
			redirect: 'follow',
			signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
			headers: {
				'user-agent':
					'Mozilla/5.0 (compatible; LinksPreviewBot/1.0; +https://developers.cloudflare.com/workers/)',
				accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5'
			}
		});

		const finalUrl = response.url || normalized;
		const finalOrigin = new URL(finalUrl).origin;
		const finalDomain = formatDomain(finalUrl);

		if (!response.ok) {
			return {
				title: finalDomain,
				subtitle: '',
				image_url: `${finalOrigin}/favicon.ico`,
				favicon_url: `${finalOrigin}/favicon.ico`,
				domain: finalDomain,
				source_url: finalUrl,
				warning: `Site returned HTTP ${response.status}. You can still fill in details manually.`
			};
		}

		const contentType = response.headers.get('content-type') ?? '';
		if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
			return {
				title: finalDomain,
				subtitle: '',
				image_url: contentType.startsWith('image/') ? finalUrl : `${finalOrigin}/favicon.ico`,
				favicon_url: `${finalOrigin}/favicon.ico`,
				domain: finalDomain,
				source_url: finalUrl
			};
		}

		const html = await readLimitedText(response);

		const metaMap = new Map<string, string>();
		const metaRegex = /<meta\b[^>]*>/gi;
		let metaMatch: RegExpExecArray | null;
		while ((metaMatch = metaRegex.exec(html)) !== null) {
			const attrs = parseAttributes(metaMatch[0]);
			const key = (attrs.property || attrs.name || '').toLowerCase();
			const content = attrs.content?.trim();
			if (key && content && !metaMap.has(key)) {
				metaMap.set(key, content);
			}
		}

		const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
		const docTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]) : '';

		let appleTouchIcon = '';
		let iconHref = '';
		const linkRegex = /<link\b[^>]*>/gi;
		let linkMatch: RegExpExecArray | null;
		while ((linkMatch = linkRegex.exec(html)) !== null) {
			const attrs = parseAttributes(linkMatch[0]);
			const rel = (attrs.rel || '').toLowerCase();
			const href = attrs.href;
			if (!href) continue;
			if (rel.includes('apple-touch-icon') && !appleTouchIcon) {
				appleTouchIcon = resolveUrl(href, finalUrl);
			} else if (rel.includes('icon') && !iconHref) {
				iconHref = resolveUrl(href, finalUrl);
			}
		}

		const title = (
			metaMap.get('og:title') ||
			metaMap.get('twitter:title') ||
			docTitle ||
			finalDomain
		).slice(0, 140);

		const subtitle = (
			metaMap.get('og:description') ||
			metaMap.get('twitter:description') ||
			metaMap.get('description') ||
			''
		).slice(0, 240);

		const ogImage = resolveUrl(
			metaMap.get('og:image:secure_url') ||
				metaMap.get('og:image') ||
				metaMap.get('twitter:image:src') ||
				metaMap.get('twitter:image'),
			finalUrl
		);

		const faviconUrl = appleTouchIcon || iconHref || `${finalOrigin}/favicon.ico`;

		return {
			title,
			subtitle,
			image_url: ogImage || faviconUrl,
			favicon_url: faviconUrl,
			domain: finalDomain,
			source_url: finalUrl
		};
	} catch (error) {
		const isTimeout = error instanceof Error && error.name === 'TimeoutError';
		return {
			title: domain,
			subtitle: '',
			image_url: fallbackFavicon,
			favicon_url: fallbackFavicon,
			domain,
			source_url: normalized,
			warning: isTimeout
				? 'Preview fetch timed out. Fill in details manually or retry.'
				: 'Could not reach the page for preview metadata. You can still enter fields manually.'
		};
	}
}
