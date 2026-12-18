export type CardStyle = 'compact' | 'featured';

export type SocialPlatform =
	| 'github'
	| 'x'
	| 'linkedin'
	| 'mail'
	| 'globe'
	| 'youtube'
	| 'mastodon';

export interface SocialItem {
	platform: SocialPlatform;
	label: string;
	url: string;
}

export interface Profile {
	id: number;
	display_name: string;
	bio: string;
	avatar_url: string;
	socials: SocialItem[];
	updated_at: string;
}

export interface LinkItem {
	id: string;
	title: string;
	url: string;
	subtitle: string;
	image_url: string;
	card_style: CardStyle;
	sort_order: number;
	is_active: boolean;
	clicks: number;
	created_at: string;
}

export interface FetchedMeta {
	title: string;
	subtitle: string;
	image_url: string;
	favicon_url: string;
	domain: string;
	source_url: string;
	warning?: string;
}
