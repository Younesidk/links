-- Initial schema for self-hosted personal link hub

CREATE TABLE IF NOT EXISTS profile (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	display_name TEXT NOT NULL,
	bio TEXT NOT NULL DEFAULT '',
	avatar_url TEXT NOT NULL DEFAULT '',
	socials_json TEXT NOT NULL DEFAULT '[]',
	updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS links (
	id TEXT PRIMARY KEY,
	title TEXT NOT NULL,
	url TEXT NOT NULL,
	subtitle TEXT NOT NULL DEFAULT '',
	image_url TEXT NOT NULL DEFAULT '',
	card_style TEXT NOT NULL DEFAULT 'compact' CHECK (card_style IN ('compact', 'featured')),
	sort_order INTEGER NOT NULL DEFAULT 0,
	is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
	clicks INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_links_active_order
	ON links (is_active, sort_order ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_links_order
	ON links (sort_order ASC, created_at ASC);
