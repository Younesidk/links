<script lang="ts">
	import { formatDomain, getMonogram } from '#lib/url.ts';

	interface Props {
		src: string;
		alt: string;
		title: string;
		url: string;
		variant?: 'featured' | 'compact' | 'avatar';
		class?: string;
	}

	let { src, alt, title, url, variant = 'compact', class: className = '' }: Props = $props();

	let failedSrc = $state<string | null>(null);

	const trimmedSrc = $derived(src.trim());
	const canShowImage = $derived(Boolean(trimmedSrc) && failedSrc !== trimmedSrc);
	const monogram = $derived(getMonogram(title, url));
	const domain = $derived(formatDomain(url));

	function handleError() {
		failedSrc = trimmedSrc;
	}
</script>

<div
	class={[
		'relative overflow-hidden bg-[#141418] select-none',
		className
	]}
>
	{#if canShowImage}
		<img
			src={trimmedSrc}
			{alt}
			loading="lazy"
			decoding="async"
			onerror={handleError}
			class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
		/>
	{:else}
		<div
			class="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#141419]"
			aria-hidden="true"
		>
			<div
				class="pointer-events-none absolute inset-0 opacity-60"
				style="background-image: linear-gradient(to right, #23232a 1px, transparent 1px), linear-gradient(to bottom, #23232a 1px, transparent 1px); background-size: 20px 20px;"
			></div>
			<div class="relative z-10 flex flex-col items-center gap-1 px-2 text-center">
				<span
					class={[
						'font-mono font-medium tracking-wider text-ink',
						variant === 'featured' ? 'text-2xl' : variant === 'avatar' ? 'text-xl' : 'text-sm'
					]}
				>
					{monogram}
				</span>
				{#if variant === 'featured' && domain}
					<span class="font-mono text-[11px] tracking-wide text-ochre">
						{domain}
					</span>
				{/if}
			</div>
		</div>
	{/if}
</div>
