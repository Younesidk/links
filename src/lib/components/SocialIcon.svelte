<script lang="ts">
	import type { SocialPlatform } from '#lib/types.ts';

	interface Props {
		platform: SocialPlatform;
		class?: string;
	}

	let { platform, class: className = 'h-[18px] w-[18px]' }: Props = $props();
</script>

{#if platform === 'github'}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class={className} aria-hidden="true">
		<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
	</svg>
{:else if platform === 'x'}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class={className} aria-hidden="true">
		<path d="M4 4l11.733 16h4.267l-11.733-16z" />
		<path d="M4 20l6.768-6.768m2.46-2.46l6.772-6.772" />
	</svg>
{:else if platform === 'linkedin'}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class={className} aria-hidden="true">
		<rect x="3" y="3" width="18" height="18" rx="3" />
		<path d="M8 11v5" />
		<path d="M8 8v.01" />
		<path d="M12 16v-5" />
		<path d="M16 16v-3a2 2 0 0 0-4 0" />
	</svg>
{:else if platform === 'mail'}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class={className} aria-hidden="true">
		<rect x="3" y="5" width="18" height="14" rx="2" />
		<path d="M3 7l9 6 9-6" />
	</svg>
{:else if platform === 'youtube'}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class={className} aria-hidden="true">
		<rect x="2.5" y="5" width="19" height="14" rx="4" />
		<path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none" />
	</svg>
{:else if platform === 'mastodon'}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class={className} aria-hidden="true">
		<path d="M18.6 15.2c-1.8.8-5 .9-6.6.9-1.9 0-3.6-.2-4.6-.6 0 1.4.4 2.7 1.8 3.2 1.7.6 3.5.5 5.2-.1" />
		<path d="M4.5 9.5c0-3.5 2.3-5.5 7.5-5.5s7.5 2 7.5 5.5c0 2.7-.3 4.8-.9 5.7" />
		<path d="M8.5 12V9a1.8 1.8 0 0 1 3.5 0v2.5" />
		<path d="M12 9a1.8 1.8 0 0 1 3.5 0v3" />
	</svg>
{:else}
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class={className} aria-hidden="true">
		<circle cx="12" cy="12" r="9" />
		<path d="M3.6 9h16.8" />
		<path d="M3.6 15h16.8" />
		<path d="M11.5 3a17 17 0 0 0 0 18" />
		<path d="M12.5 3a17 17 0 0 1 0 18" />
	</svg>
{/if}
