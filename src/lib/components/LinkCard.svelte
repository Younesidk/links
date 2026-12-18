<script lang="ts">
	import type { LinkItem } from '#lib/types.ts';
	import { formatDomain } from '#lib/url.ts';
	import PreviewImage from './PreviewImage.svelte';

	interface Props {
		link: Pick<LinkItem, 'id' | 'title' | 'url' | 'subtitle' | 'image_url' | 'card_style'>;
		index?: number;
		interactive?: boolean;
	}

	let { link, index = 0, interactive = true }: Props = $props();

	const domain = $derived(formatDomain(link.url));
	const indexLabel = $derived(String(index + 1).padStart(2, '0'));
	const href = $derived(interactive ? `/go/${link.id}` : undefined);
</script>

{#if link.card_style === 'featured'}
	<svelte:element
		this={interactive ? 'a' : 'div'}
		{href}
		target={interactive ? '_blank' : undefined}
		rel={interactive ? 'noopener noreferrer' : undefined}
		class={[
			'group relative flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface transition-all duration-200 ease-out',
			interactive
				? 'cursor-pointer hover:border-hairline-strong hover:bg-surface-raised active:scale-[0.994]'
				: ''
		]}
	>
		<div class="relative aspect-[16/9] w-full overflow-hidden border-b border-hairline bg-[#101014]">
			<PreviewImage
				src={link.image_url}
				alt={`Preview for ${link.title}`}
				title={link.title}
				url={link.url}
				variant="featured"
				class="h-full w-full"
			/>
			<div
				class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0b0b0c]/75 via-[#0b0b0c]/20 to-transparent"
			></div>
			<div class="absolute top-3 left-3 flex items-center gap-2">
				<span
					class="rounded-md border border-hairline-strong/80 bg-[#0b0b0c]/88 px-2 py-0.5 font-mono text-[11px] tracking-wider text-ochre"
				>
					FEATURED
				</span>
			</div>
			<div
				class="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-md border border-hairline-strong/80 bg-[#0b0b0c]/88 text-ink-secondary transition-all duration-200 group-hover:border-ochre/60 group-hover:text-ink"
				aria-hidden="true"
			>
				<svg
					viewBox="0 0 20 20"
					fill="none"
					stroke="currentColor"
					stroke-width="1.65"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
				>
					<path d="M6 14L14 6" />
					<path d="M7.5 6H14V12.5" />
				</svg>
			</div>
		</div>

		<div class="flex flex-col gap-1.5 p-4 sm:p-5">
			<div class="flex items-center justify-between gap-3">
				<span class="truncate font-mono text-xs text-ink-muted">{domain}</span>
				<span class="font-mono text-[11px] text-ink-muted/80">{indexLabel}</span>
			</div>
			<h2
				class="text-lg font-semibold tracking-[-0.015em] text-ink transition-colors duration-150 group-hover:text-white sm:text-xl"
			>
				{link.title || 'Untitled link'}
			</h2>
			{#if link.subtitle}
				<p class="line-clamp-2 text-sm leading-relaxed text-ink-secondary">
					{link.subtitle}
				</p>
			{/if}
		</div>
	</svelte:element>
{:else}
	<svelte:element
		this={interactive ? 'a' : 'div'}
		{href}
		target={interactive ? '_blank' : undefined}
		rel={interactive ? 'noopener noreferrer' : undefined}
		class={[
			'group relative flex items-center gap-3.5 rounded-xl border border-hairline bg-surface p-2.5 pr-4 transition-all duration-200 ease-out sm:gap-4 sm:p-3 sm:pr-5',
			interactive
				? 'cursor-pointer hover:border-hairline-strong hover:bg-surface-raised active:scale-[0.994]'
				: ''
		]}
	>
		<PreviewImage
			src={link.image_url}
			alt={`Preview for ${link.title}`}
			title={link.title}
			url={link.url}
			variant="compact"
			class="h-[72px] w-[104px] shrink-0 rounded-lg border border-hairline sm:h-[78px] sm:w-[120px]"
		/>

		<div class="min-w-0 flex-1 py-0.5">
			<div class="mb-0.5 flex items-center gap-2">
				<span class="truncate font-mono text-[11px] text-ink-muted">{domain}</span>
			</div>
			<h2
				class="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink transition-colors duration-150 group-hover:text-white sm:text-base"
			>
				{link.title || 'Untitled link'}
			</h2>
			{#if link.subtitle}
				<p class="mt-0.5 line-clamp-1 text-xs leading-relaxed text-ink-secondary sm:text-[13px]">
					{link.subtitle}
				</p>
			{/if}
		</div>

		<div
			class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-transparent text-ink-muted transition-all duration-200 group-hover:border-hairline-strong group-hover:bg-obsidian group-hover:text-ochre"
			aria-hidden="true"
		>
			<svg
				viewBox="0 0 20 20"
				fill="none"
				stroke="currentColor"
				stroke-width="1.65"
				stroke-linecap="round"
				stroke-linejoin="round"
				class="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
			>
				<path d="M6 14L14 6" />
				<path d="M7.5 6H14V12.5" />
			</svg>
		</div>
	</svelte:element>
{/if}
