<script lang="ts">
	import type { PageProps } from './$types';
	import type { LinkItem, Profile } from '#lib/types.ts';
	import AddLinkForm from '#lib/components/admin/AddLinkForm.svelte';
	import LinkRow from '#lib/components/admin/LinkRow.svelte';
	import ProfileEditor from '#lib/components/admin/ProfileEditor.svelte';

	let { data }: PageProps = $props();

	let activeTab = $state<'links' | 'profile'>('links');
	let showMobileAddForm = $state(false);
	let links = $derived<LinkItem[]>(data.links);
	let profile = $derived<Profile>(data.profile);

	let draggingIndex = $state<number | null>(null);
	let dropTargetIndex = $state<number | null>(null);
	let reordering = $state(false);
	let statusBanner = $state('');
	let statusTone = $state<'info' | 'error'>('info');

	const activeCount = $derived(links.filter((link) => link.is_active).length);
	const totalClicks = $derived(links.reduce((sum, link) => sum + link.clicks, 0));

	let statusTimer: ReturnType<typeof setTimeout> | undefined;

	function showStatus(message: string, tone: 'info' | 'error' = 'info') {
		statusBanner = message;
		statusTone = tone;
		clearTimeout(statusTimer);
		statusTimer = setTimeout(() => {
			statusBanner = '';
		}, 3500);
	}

	function handleCreated(created: LinkItem) {
		links = [...links, created];
		showMobileAddForm = false;
		showStatus(`Added "${created.title}".`);
	}

	function handleUpdated(updated: LinkItem) {
		links = links.map((item) => (item.id === updated.id ? updated : item));
		showStatus(`Saved "${updated.title}".`);
	}

	function handleDeleted(id: string) {
		const target = links.find((item) => item.id === id);
		links = links.filter((item) => item.id !== id).map((item, idx) => ({ ...item, sort_order: idx }));
		showStatus(target ? `Removed "${target.title}".` : 'Removed link.');
	}

	function handleProfileSaved(updated: Profile) {
		profile = updated;
		showStatus('Updated profile header.');
	}

	async function persistOrder(nextLinks: LinkItem[], previousLinks: LinkItem[]) {
		links = nextLinks.map((item, idx) => ({ ...item, sort_order: idx }));
		reordering = true;
		try {
			const res = await fetch('/api/admin/links/reorder', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ orderedIds: nextLinks.map((item) => item.id) })
			});
			const payload = (await res.json()) as { links?: LinkItem[]; error?: string };
			if (!res.ok || !payload.links) {
				links = previousLinks;
				showStatus(payload.error || 'Could not save new link order.', 'error');
				return;
			}
			links = payload.links;
			showStatus('Saved new order.');
		} catch {
			links = previousLinks;
			showStatus('Network error while saving order.', 'error');
		} finally {
			reordering = false;
		}
	}

	async function handleMove(index: number, direction: -1 | 1) {
		const targetIndex = index + direction;
		if (targetIndex < 0 || targetIndex >= links.length || reordering) return;

		const previous = [...links];
		const next = [...links];
		const [moved] = next.splice(index, 1);
		next.splice(targetIndex, 0, moved);

		await persistOrder(next, previous);
	}

	function handleDragStart(index: number) {
		draggingIndex = index;
	}

	function handleDragOver(event: DragEvent, index: number) {
		event.preventDefault();
		if (draggingIndex === null || draggingIndex === index) {
			dropTargetIndex = null;
			return;
		}
		dropTargetIndex = index;
	}

	async function handleDrop(event: DragEvent, targetIndex: number) {
		event.preventDefault();
		const sourceIndex = draggingIndex;
		draggingIndex = null;
		dropTargetIndex = null;

		if (sourceIndex === null || sourceIndex === targetIndex || reordering) return;

		const previous = [...links];
		const next = [...links];
		const [moved] = next.splice(sourceIndex, 1);
		next.splice(targetIndex, 0, moved);

		await persistOrder(next, previous);
	}

	function handleDragEnd() {
		draggingIndex = null;
		dropTargetIndex = null;
	}
</script>

<svelte:head>
	<title>Admin — {profile.display_name}</title>
</svelte:head>

<div class="min-h-dvh pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-16">
	<header class="static border-b border-hairline bg-obsidian/92 backdrop-blur-md md:sticky md:top-0 md:z-30">
		<div class="mx-auto flex max-w-[1040px] items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
			<div class="flex min-w-0 items-center gap-2.5 sm:gap-3">
				<div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline-strong bg-surface font-mono text-xs font-medium text-ochre">
					//
				</div>
				<div class="min-w-0">
					<h1 class="truncate text-sm font-semibold tracking-[-0.01em] text-ink sm:text-base">
						Links Studio
					</h1>
					<p class="hidden font-mono text-[11px] text-ink-muted sm:block">
						CLOUDFLARE D1 · {activeCount}/{links.length} ACTIVE · {totalClicks} CLICKS
					</p>
				</div>
			</div>

			<div class="flex shrink-0 items-center gap-2 sm:gap-3">
				<nav aria-label="Editor sections" class="inline-flex rounded-lg border border-hairline bg-surface p-0.5 sm:p-1">
					<button
						type="button"
						onclick={() => (activeTab = 'links')}
						aria-current={activeTab === 'links' ? 'page' : undefined}
						class={[
							'h-9 cursor-pointer rounded-md px-2.5 text-xs font-medium transition-colors sm:px-3',
							activeTab === 'links'
								? 'bg-surface-raised text-ochre'
								: 'text-ink-secondary hover:text-ink'
						]}
					>
						Links ({links.length})
					</button>
					<button
						type="button"
						onclick={() => (activeTab = 'profile')}
						aria-current={activeTab === 'profile' ? 'page' : undefined}
						class={[
							'h-9 cursor-pointer rounded-md px-2.5 text-xs font-medium transition-colors sm:px-3',
							activeTab === 'profile'
								? 'bg-surface-raised text-ochre'
								: 'text-ink-secondary hover:text-ink'
						]}
					>
						Profile
					</button>
				</nav>

				<a
					href="/"
					aria-label="View live page"
					class="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ochre/70 hover:bg-surface-raised sm:px-3.5"
				>
					<span class="sm:hidden">Live</span>
					<span class="hidden sm:inline">View live page</span>
					<span aria-hidden="true">&rarr;</span>
				</a>
			</div>
		</div>
	</header>

	<main class="mx-auto mt-5 flex max-w-[1040px] flex-col gap-5 px-4 sm:mt-8 sm:gap-6 sm:px-6 lg:px-8">
		{#if statusBanner}
			<div
				role={statusTone === 'error' ? 'alert' : 'status'}
				class={[
					'flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs',
					statusTone === 'error'
						? 'border-danger/40 bg-danger/10 text-red-300'
						: 'border-ochre/35 bg-ochre/10 text-ochre-bright'
				]}
			>
				<span>{statusBanner}</span>
				<button
					type="button"
					onclick={() => (statusBanner = '')}
					aria-label="Dismiss message"
					class="cursor-pointer font-mono text-[11px] opacity-75 hover:opacity-100"
				>
					Dismiss
				</button>
			</div>
		{/if}

		{#if activeTab === 'links'}
			<!-- Mobile quick toggle button right above links list -->
			<div class="lg:hidden">
				<button
					type="button"
					onclick={() => (showMobileAddForm = !showMobileAddForm)}
					aria-expanded={showMobileAddForm}
					class={[
						'inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors active:scale-[0.99]',
						showMobileAddForm
							? 'border-hairline-strong bg-surface text-ink-secondary hover:text-ink'
							: 'border-ochre bg-ochre text-obsidian hover:bg-ochre-bright'
					]}
				>
					<span>{showMobileAddForm ? 'Hide add link form' : '+ Add link'}</span>
				</button>
			</div>

			<!-- Always visible on desktop (lg+), expandable on mobile -->
			<div class={[showMobileAddForm ? 'block' : 'hidden lg:block']}>
				<AddLinkForm
					onCreated={handleCreated}
					onClose={() => (showMobileAddForm = false)}
				/>
			</div>

			<section class="flex flex-col gap-3">
				<div class="flex flex-wrap items-center justify-between gap-2 px-0.5">
					<div>
						<h2 class="text-sm font-semibold text-ink sm:text-base">Manage &amp; reorder links</h2>
						<p class="text-xs text-ink-secondary">
							Use Up/Down buttons on any device, or drag cards on desktop. Changes save immediately.
						</p>
					</div>
					<span class="font-mono text-[11px] text-ink-muted">
						{reordering ? 'SAVING ORDER...' : `${activeCount}/${links.length} ACTIVE · ${totalClicks} CLICKS`}
					</span>
				</div>

				{#if links.length > 0}
					<ul class="flex flex-col gap-3">
						{#each links as link, i (link.id)}
							<LinkRow
								{link}
								index={i}
								total={links.length}
								isDragging={draggingIndex === i}
								isDropTarget={dropTargetIndex === i}
								{reordering}
								onMove={handleMove}
								onUpdated={handleUpdated}
								onDeleted={handleDeleted}
								onDragStart={handleDragStart}
								onDragOver={handleDragOver}
								onDrop={handleDrop}
								onDragEnd={handleDragEnd}
							/>
						{/each}
					</ul>
				{:else}
					<div class="rounded-xl border border-dashed border-hairline bg-surface p-8 text-center">
						<p class="font-mono text-xs text-ink-muted uppercase">No links yet</p>
						<p class="mt-1.5 text-sm text-ink-secondary">
							Tap "+ Add link" to fetch a preview and create your first link.
						</p>
					</div>
				{/if}
			</section>
		{:else}
			<ProfileEditor {profile} onSaved={handleProfileSaved} />
		{/if}
	</main>
</div>
