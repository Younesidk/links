-- Local development seed data (idempotent)

INSERT OR REPLACE INTO profile (id, display_name, bio, avatar_url, socials_json, updated_at)
VALUES (
	1,
	'Younes',
	'Systems builder, homelab tinkerer, and interface craftsperson. Shipping fast tools on the edge and documenting what breaks along the way.',
	'/previews/avatar.svg',
	'[{"platform":"github","label":"GitHub","url":"https://github.com"},{"platform":"x","label":"X","url":"https://x.com"},{"platform":"linkedin","label":"LinkedIn","url":"https://linkedin.com"},{"platform":"mail","label":"Email","url":"mailto:hello@example.com"}]',
	strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
);

INSERT OR REPLACE INTO links (id, title, url, subtitle, image_url, card_style, sort_order, is_active, clicks)
VALUES
	(
		'lnk_homelab',
		'Homelab Architecture Notes',
		'https://github.com/younes/homelab',
		'Proxmox cluster topology, WireGuard mesh, and declarative Cloudflare Tunnel configs.',
		'/previews/homelab-blueprint.svg',
		'featured',
		0,
		1,
		42
	),
	(
		'lnk_edge_bench',
		'Workers + D1 Latency Benchmarks',
		'https://developers.cloudflare.com/d1/',
		'Cold start profiles and SQLite read timings measured across twelve edge PoPs.',
		'/previews/edge-benchmarks.svg',
		'compact',
		1,
		1,
		19
	),
	(
		'lnk_dotfiles',
		'Dotfiles & Terminal Setup',
		'https://github.com/younes/dotfiles',
		'Ghostty, Neovim, Bun tooling, and reproducible shell aliases for daily work.',
		'/previews/dotfiles-grid.svg',
		'compact',
		2,
		1,
		31
	),
	(
		'lnk_field_notes',
		'Field Notes: Designing Quiet Interfaces',
		'https://svelte.dev/docs/svelte/overview',
		'Why high-contrast monochrome surfaces and tight type scales outlast visual trends.',
		'/previews/quiet-interfaces.svg',
		'featured',
		3,
		1,
		27
	),
	(
		'lnk_reading',
		'2026 Reading & Reference Index',
		'https://news.ycombinator.com',
		'Systems papers, typography essays, and hardware teardowns worth bookmarking.',
		'/previews/reading-index.svg',
		'compact',
		4,
		1,
		14
	);
