<script lang="ts">
	import type { CardStyle, FetchedMeta, LinkItem } from '#lib/types.ts';
	import { formatDomain } from '#lib/url.ts';
	import PreviewImage from '#lib/components/PreviewImage.svelte';

	interface Props {
		link: LinkItem;
		index: number;
		total: number;
		isDragging: boolean;
		isDropTarget: boolean;
		reordering: boolean;
		onMove: (index: number, direction: -1 | 1) => void;
		onUpdated: (link: LinkItem) => void;
		onDeleted: (id: string) => void;
		onDragStart: (index: number) => void;
		onDragOver: (event: DragEvent, index: number) => void;
		onDrop: (event: DragEvent, index: number) => void;
		onDragEnd: () => void;
	}

	let {
		link,
		index,
		total,
		isDragging,
		isDropTarget,
		reordering,
		onMove,
		onUpdated,
		onDeleted,
		onDragStart,
		onDragOver,
		onDrop,
		onDragEnd
	}: Props = $props();

	let editing = $state(false);
	let confirmingDelete = $state(false);
	let busy = $state(false);
	let refetching = $state(false);
	let editError = $state('');

	let draftTitle = $state('');
	let draftUrl = $state('');
	let draftSubtitle = $state('');
	let draftImageUrl = $state('');
	let draftStyle = $state<CardStyle>('compact');

	const domain = $derived(formatDomain(link.url));
	const positionLabel = $derived(String(index + 1).padStart(2, '0'));

	function openEditor() {
		draftTitle = link.title;
		draftUrl = link.url;
		draftSubtitle = link.subtitle;
		draftImageUrl = link.image_url;
		draftStyle = link.card_style;
		editError = '';
		confirmingDelete = false;
		editing = true;
	}

	function closeEditor() {
		editing = false;
		editError = '';
	}

	async function toggleActive() {
		busy = true;
		editError = '';
		try {
			const res = await fetch(`/api/admin/links/${link.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ is_active: !link.is_active })
			});
			const payload = (await res.json()) as { link?: LinkItem; error?: string };
			if (res.ok && payload.link) {
				onUpdated(payload.link);
			} else {
				editError = payload.error || 'Could not update visibility.';
			}
		} catch {
			editError = 'Network error while updating visibility.';
		} finally {
			busy = false;
		}
	}

	async function refetchPreview() {
		if (!draftUrl.trim()) return;
		refetching = true;
		editError = '';
		try {
			const res = await fetch('/api/admin/fetch-meta', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ url: draftUrl.trim() })
			});
			const payload = (await res.json()) as { meta?: FetchedMeta; error?: string };
			if (!res.ok || !payload.meta) {
				editError = payload.error || 'Could not refresh preview metadata.';
				return;
			}
			draftUrl = payload.meta.source_url;
			if (payload.meta.title) draftTitle = payload.meta.title;
			if (payload.meta.subtitle) draftSubtitle = payload.meta.subtitle;
			if (payload.meta.image_url) draftImageUrl = payload.meta.image_url;
		} catch {
			editError = 'Network error while fetching preview.';
		} finally {
			refetching = false;
		}
	}

	async function saveEdit(event: SubmitEvent) {
		event.preventDefault();
		editError = '';
		busy = true;
		try {
			const res = await fetch(`/api/admin/links/${link.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					title: draftTitle.trim(),
					url: draftUrl.trim(),
					subtitle: draftSubtitle.trim(),
					image_url: draftImageUrl.trim(),
					card_style: draftStyle
				})
			});
			const payload = (await res.json()) as { link?: LinkItem; error?: string };
			if (!res.ok || !payload.link) {
				editError = payload.error || 'Could not save changes.';
				return;
			}
			onUpdated(payload.link);
			editing = false;
		} catch {
			editError = 'Network error while saving changes.';
		} finally {
			busy = false;
		}
	}

	async function confirmDelete() {
		busy = true;
		editError = '';
		try {
			const res = await fetch(`/api/admin/links/${link.id}`, {
				method: 'DELETE'
			});
			if (res.ok) {
				onDeleted(link.id);
			} else {
				const payload = (await res.json()) as { error?: string };
				editError = payload.error || 'Could not delete link.';
				confirmingDelete = false;
			}
		} catch {
			editError = 'Network error while deleting link.';
			confirmingDelete = false;
		} finally {
			busy = false;
		}
	}
</script>

<li
	draggable={!editing}
	ondragstart={() => onDragStart(index)}
	ondragover={(event) => onDragOver(event, index)}
	ondrop={(event) => onDrop(event, index)}
	ondragend={onDragEnd}
	class={[
		'rounded-xl border bg-surface transition-all duration-150',
		isDropTarget ? 'border-ochre ring-1 ring-ochre/50' : 'border-hairline',
		isDragging ? 'opacity-45' : 'opacity-100',
		!link.is_active && !editing ? 'bg-surface-subtle' : ''
	]}
>
	<div class="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
		<div class="flex items-center justify-between gap-2 sm:justify-start">
			<div class="flex items-center gap-1.5">
				<span
					title="Drag to reorder"
					class="hidden h-9 w-7 cursor-grab items-center justify-center rounded-md text-ink-muted hover:bg-surface-raised hover:text-ink active:cursor-grabbing sm:flex"
					aria-hidden="true"
				>
					<svg viewBox="0 0 16 16" fill="currentColor" class="h-4 w-4">
						<circle cx="5.5" cy="4" r="1.2" />
						<circle cx="10.5" cy="4" r="1.2" />
						<circle cx="5.5" cy="8" r="1.2" />
						<circle cx="10.5" cy="8" r="1.2" />
						<circle cx="5.5" cy="12" r="1.2" />
						<circle cx="10.5" cy="12" r="1.2" />
					</svg>
				</span>

				<div class="flex items-center gap-1">
					<button
						type="button"
						onclick={() => onMove(index, -1)}
						disabled={index === 0 || reordering}
						aria-label={`Move ${link.title} up`}
						title="Move up"
						class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-obsidian text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
					>
						<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true">
							<path d="M5 12.5L10 7.5L15 12.5" />
						</svg>
					</button>
					<button
						type="button"
						onclick={() => onMove(index, 1)}
						disabled={index === total - 1 || reordering}
						aria-label={`Move ${link.title} down`}
						title="Move down"
						class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-obsidian text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
					>
						<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true">
							<path d="M5 7.5L10 12.5L15 7.5" />
						</svg>
					</button>
				</div>
			</div>

			<span class="font-mono text-xs text-ink-muted sm:hidden">#{positionLabel}</span>
		</div>

		<div class="flex min-w-0 flex-1 items-center gap-3.5">
			<PreviewImage
				src={link.image_url}
				alt={`Preview for ${link.title}`}
				title={link.title}
				url={link.url}
				variant="compact"
				class={[
					'aspect-[1200/630] w-[104px] shrink-0 rounded-lg border border-hairline sm:w-[124px]',
					!link.is_active ? 'opacity-50 grayscale' : ''
				].join(' ')}
			/>

			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-center gap-2">
					<span class="hidden font-mono text-[11px] text-ink-muted sm:inline">#{positionLabel}</span>
					<span
						class={[
							'rounded border px-1.5 py-0.5 font-mono text-[10px] tracking-wider uppercase',
							link.card_style === 'featured'
								? 'border-ochre/40 bg-ochre/10 text-ochre'
								: 'border-hairline bg-obsidian text-ink-muted'
						]}
					>
						{link.card_style}
					</span>
					{#if !link.is_active}
						<span class="rounded border border-hairline bg-obsidian px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-ink-muted uppercase">
							Hidden
						</span>
					{/if}
					<span class="font-mono text-[11px] text-ink-muted">
						{link.clicks} {link.clicks === 1 ? 'click' : 'clicks'}
					</span>
				</div>

				<p
					class={[
						'mt-1 truncate text-sm font-semibold sm:text-[15px]',
						link.is_active ? 'text-ink' : 'text-ink-secondary line-through'
					]}
				>
					{link.title}
				</p>
				<p class="truncate font-mono text-xs text-ink-muted">{domain}</p>
			</div>
		</div>

		<div class="w-full border-t border-hairline pt-3 sm:w-auto sm:border-t-0 sm:pt-0">
			{#if confirmingDelete}
				<div class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
					<button
						type="button"
						onclick={confirmDelete}
						disabled={busy}
						class="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg bg-danger px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 sm:h-9"
					>
						Confirm delete
					</button>
					<button
						type="button"
						onclick={() => (confirmingDelete = false)}
						disabled={busy}
						class="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-obsidian px-3 text-xs text-ink-secondary hover:text-ink sm:h-9"
					>
						Cancel
					</button>
				</div>
			{:else}
				<div class="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:items-center">
					<button
						type="button"
						onclick={toggleActive}
						disabled={busy}
						aria-pressed={link.is_active}
						class={[
							'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 font-mono text-xs transition-colors sm:h-9',
							link.is_active
								? 'border-hairline-strong bg-obsidian text-ink hover:border-ochre/60'
								: 'border-hairline bg-obsidian text-ink-muted hover:text-ink'
						]}
					>
						<span
							class={[
								'h-2 w-2 rounded-full',
								link.is_active ? 'bg-ochre' : 'bg-ink-muted/40'
							]}
							aria-hidden="true"
						></span>
						<span>{link.is_active ? 'Active' : 'Hidden'}</span>
					</button>

					<button
						type="button"
						onclick={editing ? closeEditor : openEditor}
						disabled={busy}
						class="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-obsidian px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink sm:h-9"
					>
						{editing ? 'Close' : 'Edit'}
					</button>

					<button
						type="button"
						onclick={() => (confirmingDelete = true)}
						disabled={busy}
						class="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-obsidian px-3 text-xs font-medium text-ink-muted transition-colors hover:border-danger/60 hover:text-red-300 sm:h-9"
					>
						Delete
					</button>
				</div>
			{/if}
		</div>
	</div>

	{#if editError && !editing}
		<div class="border-t border-hairline px-4 py-2.5">
			<p role="alert" class="text-xs text-red-300">{editError}</p>
		</div>
	{/if}

	{#if editing}
		<form
			onsubmit={saveEdit}
			class="flex flex-col gap-4 border-t border-hairline bg-obsidian/70 p-4 sm:p-5"
		>
			{#if editError}
				<p
					role="alert"
					class="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-300"
				>
					{editError}
				</p>
			{/if}

			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
				<div>
					<label for={`edit-title-${link.id}`} class="mb-1.5 block text-xs text-ink-secondary">
						Title
					</label>
					<input
						id={`edit-title-${link.id}`}
						type="text"
						bind:value={draftTitle}
						maxlength="140"
						required
						class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-surface px-3.5 text-base text-ink focus:border-ochre focus:outline-none sm:text-sm"
					/>
				</div>

				<div>
					<label for={`edit-url-${link.id}`} class="mb-1.5 block text-xs text-ink-secondary">
						URL
					</label>
					<div class="flex flex-col gap-2 sm:flex-row">
						<input
							id={`edit-url-${link.id}`}
							type="text"
							inputmode="url"
							bind:value={draftUrl}
							required
							class="h-11 min-h-11 w-full shrink-0 rounded-lg border border-hairline bg-surface px-3.5 font-mono text-base text-ink focus:border-ochre focus:outline-none sm:min-w-0 sm:flex-1 sm:text-sm"
						/>
						<button
							type="button"
							onclick={refetchPreview}
							disabled={refetching}
							class="h-11 w-full shrink-0 cursor-pointer rounded-lg border border-hairline-strong bg-surface-raised px-3.5 font-mono text-xs text-ink-secondary hover:text-ink disabled:opacity-50 sm:w-auto"
						>
							{refetching ? 'Fetching...' : 'Refetch'}
						</button>
					</div>
				</div>

				<div>
					<label for={`edit-subtitle-${link.id}`} class="mb-1.5 block text-xs text-ink-secondary">
						Subtitle
					</label>
					<input
						id={`edit-subtitle-${link.id}`}
						type="text"
						bind:value={draftSubtitle}
						maxlength="240"
						class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-surface px-3.5 text-base text-ink focus:border-ochre focus:outline-none sm:text-sm"
					/>
				</div>

				<div>
					<label for={`edit-image-${link.id}`} class="mb-1.5 block text-xs text-ink-secondary">
						Preview Image URL
					</label>
					<input
						id={`edit-image-${link.id}`}
						type="text"
						bind:value={draftImageUrl}
						class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-surface px-3.5 font-mono text-base text-ink focus:border-ochre focus:outline-none sm:text-sm"
					/>
				</div>
			</div>

			<div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
				<fieldset class="inline-flex w-fit rounded-lg border border-hairline bg-surface p-1">
					<legend class="sr-only">Card style</legend>
					<button
						type="button"
						onclick={() => (draftStyle = 'compact')}
						aria-pressed={draftStyle === 'compact'}
						class={[
							'h-9 cursor-pointer rounded-md px-3 font-mono text-xs transition-colors',
							draftStyle === 'compact'
								? 'bg-surface-raised text-ochre'
								: 'text-ink-secondary hover:text-ink'
						]}
					>
						Compact
					</button>
					<button
						type="button"
						onclick={() => (draftStyle = 'featured')}
						aria-pressed={draftStyle === 'featured'}
						class={[
							'h-9 cursor-pointer rounded-md px-3 font-mono text-xs transition-colors',
							draftStyle === 'featured'
								? 'bg-surface-raised text-ochre'
								: 'text-ink-secondary hover:text-ink'
						]}
					>
						Featured
					</button>
				</fieldset>

				<div class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
					<button
						type="button"
						onclick={closeEditor}
						class="h-11 cursor-pointer rounded-lg border border-hairline bg-surface px-4 text-xs font-medium text-ink-secondary hover:text-ink sm:h-10"
					>
						Cancel
					</button>
					<button
						type="submit"
						disabled={busy}
						class="h-11 cursor-pointer rounded-lg bg-ochre px-4 text-xs font-semibold text-obsidian hover:bg-ochre-bright disabled:opacity-50 sm:h-10"
					>
						{busy ? 'Saving...' : 'Save changes'}
					</button>
				</div>
			</div>
		</form>
	{/if}
</li>
