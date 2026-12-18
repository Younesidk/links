<script lang="ts">
	import type { CardStyle, FetchedMeta, LinkItem } from '#lib/types.ts';
	import LinkCard from '#lib/components/LinkCard.svelte';

	interface Props {
		onCreated: (link: LinkItem) => void;
		onClose?: () => void;
	}

	let { onCreated, onClose }: Props = $props();

	let url = $state('');
	let title = $state('');
	let subtitle = $state('');
	let imageUrl = $state('');
	let cardStyle = $state<CardStyle>('compact');
	let isActive = $state(true);

	let fetching = $state(false);
	let saving = $state(false);
	let errorMessage = $state('');
	let fetchNotice = $state('');
	let hasFetched = $state(false);

	const previewLink = $derived({
		id: 'preview',
		title: title.trim() || 'Link title preview',
		url: url.trim() || 'https://example.com',
		subtitle: subtitle.trim(),
		image_url: imageUrl.trim(),
		card_style: cardStyle
	});

	const canSubmit = $derived(Boolean(url.trim()) && Boolean(title.trim()) && !saving);

	async function handleFetchMeta() {
		errorMessage = '';
		fetchNotice = '';

		const trimmed = url.trim();
		if (!trimmed) {
			errorMessage = 'Paste a URL first, then fetch its preview.';
			return;
		}

		fetching = true;
		try {
			const res = await fetch('/api/admin/fetch-meta', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ url: trimmed })
			});
			const payload = (await res.json()) as { meta?: FetchedMeta; error?: string };

			if (!res.ok || !payload.meta) {
				errorMessage = payload.error || 'Could not fetch preview metadata.';
				return;
			}

			const meta = payload.meta;
			url = meta.source_url;
			title = meta.title;
			subtitle = meta.subtitle;
			imageUrl = meta.image_url;
			hasFetched = true;

			if (meta.warning) {
				fetchNotice = meta.warning;
			} else {
				fetchNotice = `Fetched metadata from ${meta.domain}. Review or edit before saving.`;
			}
		} catch {
			errorMessage = 'Network error while fetching preview.';
		} finally {
			fetching = false;
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		errorMessage = '';

		if (!url.trim()) {
			errorMessage = 'Enter a destination URL.';
			return;
		}
		if (!title.trim()) {
			errorMessage = 'Enter a title for this link.';
			return;
		}

		saving = true;
		try {
			const res = await fetch('/api/admin/links', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					url: url.trim(),
					title: title.trim(),
					subtitle: subtitle.trim(),
					image_url: imageUrl.trim(),
					card_style: cardStyle,
					is_active: isActive
				})
			});
			const payload = (await res.json()) as { link?: LinkItem; error?: string };

			if (!res.ok || !payload.link) {
				errorMessage = payload.error || 'Could not save link.';
				return;
			}

			onCreated(payload.link);
			url = '';
			title = '';
			subtitle = '';
			imageUrl = '';
			cardStyle = 'compact';
			isActive = true;
			fetchNotice = '';
			hasFetched = false;
		} catch {
			errorMessage = 'Network error while saving link.';
		} finally {
			saving = false;
		}
	}
</script>

<section class="rounded-xl border border-hairline bg-surface p-4 sm:p-6">
	<div class="mb-5 flex items-start justify-between gap-3 border-b border-hairline pb-4">
		<div>
			<h2 class="text-base font-semibold tracking-[-0.01em] text-ink">Add link</h2>
			<p class="mt-0.5 text-xs text-ink-secondary">
				Paste a URL to pull OpenGraph title, description, and preview image, then refine before saving.
			</p>
		</div>
		<div class="flex shrink-0 items-center gap-2">
			<span class="hidden font-mono text-[11px] text-ink-muted sm:inline">POST /api/admin/links</span>
			{#if onClose}
				<button
					type="button"
					onclick={onClose}
					class="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-obsidian px-3 text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-ink lg:hidden"
				>
					Close
				</button>
			{/if}
		</div>
	</div>

	<form onsubmit={handleSubmit} class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
		<div class="flex flex-col gap-4">
			<div>
				<label for="new-link-url" class="mb-1.5 block text-xs font-medium text-ink-secondary">
					Destination URL
				</label>
				<div class="flex flex-col gap-2 sm:flex-row">
					<input
						id="new-link-url"
						type="text"
						inputmode="url"
						bind:value={url}
						placeholder="https://github.com/younes/project"
						class="h-11 min-h-11 w-full shrink-0 rounded-lg border border-hairline bg-obsidian px-3.5 font-mono text-base text-ink placeholder:text-ink-muted/60 focus:border-ochre focus:outline-none sm:min-w-0 sm:flex-1 sm:text-sm"
					/>
					<button
						type="button"
						onclick={handleFetchMeta}
						disabled={fetching}
						class="inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-hairline-strong bg-surface-raised px-4 text-sm font-medium text-ink transition-colors hover:border-ochre/70 hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
					>
						{#if fetching}
							<span
								class="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-ochre border-t-transparent"
								aria-hidden="true"
							></span>
							<span>Fetching...</span>
						{:else}
							<span>Fetch Preview</span>
						{/if}
					</button>
				</div>
			</div>

			{#if fetchNotice}
				<p class="rounded-lg border border-ochre/30 bg-ochre/10 px-3 py-2 text-xs text-ochre-bright">
					{fetchNotice}
				</p>
			{/if}

			{#if errorMessage}
				<p
					role="alert"
					class="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-300"
				>
					{errorMessage}
				</p>
			{/if}

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="new-link-title" class="mb-1.5 block text-xs font-medium text-ink-secondary">
						Title
					</label>
					<input
						id="new-link-title"
						type="text"
						bind:value={title}
						maxlength="140"
						placeholder="Project or article title"
						class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-obsidian px-3.5 text-base text-ink placeholder:text-ink-muted/60 focus:border-ochre focus:outline-none sm:text-sm"
					/>
				</div>

				<div>
					<label for="new-link-image" class="mb-1.5 block text-xs font-medium text-ink-secondary">
						Preview Image URL
					</label>
					<input
						id="new-link-image"
						type="text"
						bind:value={imageUrl}
						placeholder="https://... or /previews/..."
						class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-obsidian px-3.5 font-mono text-base text-ink placeholder:text-ink-muted/60 focus:border-ochre focus:outline-none sm:text-sm"
					/>
				</div>
			</div>

			<div>
				<label for="new-link-subtitle" class="mb-1.5 block text-xs font-medium text-ink-secondary">
					Subtitle <span class="text-ink-muted">(optional)</span>
				</label>
				<input
					id="new-link-subtitle"
					type="text"
					bind:value={subtitle}
					maxlength="240"
					placeholder="One-line context shown under the title"
					class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-obsidian px-3.5 text-base text-ink placeholder:text-ink-muted/60 focus:border-ochre focus:outline-none sm:text-sm"
				/>
			</div>

			<div class="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
				<div class="flex flex-wrap items-center gap-3">
					<fieldset class="inline-flex rounded-lg border border-hairline bg-obsidian p-1">
						<legend class="sr-only">Card style</legend>
						<button
							type="button"
							onclick={() => (cardStyle = 'compact')}
							aria-pressed={cardStyle === 'compact'}
							class={[
								'h-9 cursor-pointer rounded-md px-3 font-mono text-xs transition-colors',
								cardStyle === 'compact'
									? 'bg-surface-raised text-ochre'
									: 'text-ink-secondary hover:text-ink'
							]}
						>
							Compact
						</button>
						<button
							type="button"
							onclick={() => (cardStyle = 'featured')}
							aria-pressed={cardStyle === 'featured'}
							class={[
								'h-9 cursor-pointer rounded-md px-3 font-mono text-xs transition-colors',
								cardStyle === 'featured'
									? 'bg-surface-raised text-ochre'
									: 'text-ink-secondary hover:text-ink'
							]}
						>
							Featured
						</button>
					</fieldset>

					<label class="inline-flex h-11 cursor-pointer items-center gap-2.5 px-1 text-xs text-ink-secondary select-none">
						<input
							type="checkbox"
							bind:checked={isActive}
							class="h-4 w-4 accent-[#e5a93c]"
						/>
						<span>Visible on public page</span>
					</label>
				</div>

				<button
					type="submit"
					disabled={!canSubmit}
					class="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-ochre px-5 text-sm font-semibold text-obsidian transition-colors hover:bg-ochre-bright active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
				>
					{saving ? 'Adding...' : 'Add Link'}
				</button>
			</div>
		</div>

		<div class="flex flex-col gap-2.5 rounded-xl border border-hairline bg-obsidian/80 p-3.5">
			<div class="flex items-center justify-between">
				<span class="font-mono text-[11px] tracking-[0.12em] text-ink-muted uppercase">
					Live Card Preview
				</span>
				{#if hasFetched}
					<span class="font-mono text-[11px] text-ochre">META LOADED</span>
				{/if}
			</div>
			<div class="my-auto">
				<LinkCard link={previewLink} index={0} interactive={false} />
			</div>
		</div>
	</form>
</section>
