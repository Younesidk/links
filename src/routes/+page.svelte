<script lang="ts">
	import type { PageProps } from './$types';
	import LinkCard from '#lib/components/LinkCard.svelte';
	import PreviewImage from '#lib/components/PreviewImage.svelte';
	import SocialIcon from '#lib/components/SocialIcon.svelte';

	let { data }: PageProps = $props();

	const profile = $derived(data.profile);
	const links = $derived(data.links);
	const countLabel = $derived(String(links.length).padStart(2, '0'));
	const displayName = $derived(profile.display_name?.trim() || 'Younes');
	const pageTitle = $derived(`${displayName} — Links`);
	const pageDescription = $derived(profile.bio?.trim() || 'Curated links, builds, and notes.');
</script>

<svelte:head>
	<title>{pageTitle}</title>
	<meta name="description" content={pageDescription} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={pageTitle} />
	<meta property="og:description" content={pageDescription} />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={pageTitle} />
	<meta name="twitter:description" content={pageDescription} />
</svelte:head>

<div class="mx-auto min-h-dvh w-full max-w-[1080px] px-4 pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-12 lg:px-10 lg:py-16">
	<div class="grid grid-cols-1 gap-10 lg:grid-cols-[310px_minmax(0,1fr)] lg:gap-14">
		<aside class="lg:sticky lg:top-16 lg:self-start">
			<div class="flex flex-col gap-5">
				<div class="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-5">
					<PreviewImage
						src={profile.avatar_url}
						alt={`${profile.display_name} avatar`}
						title={profile.display_name}
						url=""
						variant="avatar"
						class="h-16 w-16 shrink-0 rounded-xl border border-hairline-strong sm:h-20 sm:w-20 lg:h-[88px] lg:w-[88px]"
					/>

					<div class="min-w-0">
						<div class="mb-1 flex items-center gap-2">
							<span class="inline-block h-1.5 w-1.5 rounded-full bg-ochre" aria-hidden="true"></span>
							<span class="font-mono text-[11px] tracking-[0.14em] text-ink-muted uppercase">
								Personal Index
							</span>
						</div>
						<h1 class="truncate text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">
							{profile.display_name}
						</h1>
					</div>
				</div>

				{#if profile.bio}
					<p class="max-w-[44ch] text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
						{profile.bio}
					</p>
				{/if}

				{#if profile.socials.length > 0}
					<nav aria-label="Social links" class="flex flex-wrap items-center gap-2">
						{#each profile.socials as social (social.platform + social.url)}
							<a
								href={social.url}
								target={social.url.startsWith('mailto:') ? undefined : '_blank'}
								rel={social.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
								aria-label={social.label}
								title={social.label}
								class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition-all duration-150 hover:border-hairline-strong hover:bg-surface-raised hover:text-ink active:scale-[0.97]"
							>
								<SocialIcon platform={social.platform} />
							</a>
						{/each}
					</nav>
				{/if}

				<div class="hidden border-t border-hairline pt-5 lg:flex lg:items-center lg:justify-between">
					<span class="font-mono text-xs text-ink-muted">
						{countLabel} {links.length === 1 ? 'LINK' : 'LINKS'}
					</span>
				</div>
			</div>
		</aside>

		<main class="min-w-0">
			{#if links.length > 0}
				<div class="mb-4 flex items-center justify-between border-b border-hairline pb-3">
					<span class="font-mono text-[11px] tracking-[0.14em] text-ink-muted uppercase">
						Curated Links
					</span>
					<span class="font-mono text-[11px] text-ink-muted">
						{countLabel} ACTIVE
					</span>
				</div>

				<ul class="flex flex-col gap-3.5 sm:gap-4">
					{#each links as link, i (link.id)}
						<li>
							<LinkCard {link} index={i} />
						</li>
					{/each}
				</ul>
			{:else}
				<div class="rounded-xl border border-hairline bg-surface p-8 text-center">
					<p class="font-mono text-xs tracking-wider text-ink-muted uppercase">No active links</p>
					<p class="mt-2 text-sm text-ink-secondary">
						Check back soon for new links and updates.
					</p>
				</div>
			{/if}

			<footer class="mt-10 flex items-center justify-between border-t border-hairline pt-5 lg:hidden">
				<span class="font-mono text-xs text-ink-muted">
					{countLabel} {links.length === 1 ? 'LINK' : 'LINKS'}
				</span>
			</footer>
		</main>
	</div>
</div>
