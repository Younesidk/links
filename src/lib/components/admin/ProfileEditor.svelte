<script lang="ts">
	import type { Profile, SocialPlatform } from '#lib/types.ts';
	import PreviewImage from '#lib/components/PreviewImage.svelte';
	import SocialIcon from '#lib/components/SocialIcon.svelte';

	interface EditableSocial {
		uid: string;
		platform: SocialPlatform;
		label: string;
		url: string;
	}

	interface Props {
		profile: Profile;
		onSaved: (profile: Profile) => void;
	}

	let { profile, onSaved }: Props = $props();

	let displayName = $derived(profile.display_name);
	let bio = $derived(profile.bio);
	let avatarUrl = $derived(profile.avatar_url);
	let socials = $derived<EditableSocial[]>(
		profile.socials.map((item, idx) => ({
			uid: `init-${idx}-${item.platform}-${item.url}`,
			platform: item.platform,
			label: item.label,
			url: item.url
		}))
	);

	let saving = $state(false);
	let errorMessage = $state('');
	let savedMessage = $state('');
	let nextUid = 1;

	const platformOptions: { value: SocialPlatform; label: string }[] = [
		{ value: 'github', label: 'GitHub' },
		{ value: 'x', label: 'X' },
		{ value: 'linkedin', label: 'LinkedIn' },
		{ value: 'mail', label: 'Email' },
		{ value: 'youtube', label: 'YouTube' },
		{ value: 'mastodon', label: 'Mastodon' },
		{ value: 'globe', label: 'Website' }
	];

	function addSocialRow() {
		if (socials.length >= 8) return;
		const uid = `new-${nextUid++}`;
		socials = [...socials, { uid, platform: 'github', label: 'GitHub', url: '' }];
	}

	function removeSocialRow(uid: string) {
		socials = socials.filter((item) => item.uid !== uid);
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		errorMessage = '';
		savedMessage = '';

		if (!displayName.trim()) {
			errorMessage = 'Display name is required.';
			return;
		}

		saving = true;
		try {
			const res = await fetch('/api/admin/profile', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					display_name: displayName.trim(),
					bio: bio.trim(),
					avatar_url: avatarUrl.trim(),
					socials: socials
						.map((item) => ({
							platform: item.platform,
							label: item.label.trim() || item.platform,
							url: item.url.trim()
						}))
						.filter((item) => Boolean(item.url))
				})
			});
			const payload = (await res.json()) as { profile?: Profile; error?: string };
			if (!res.ok || !payload.profile) {
				errorMessage = payload.error || 'Could not update profile.';
				return;
			}
			onSaved(payload.profile);
			savedMessage = 'Profile saved to D1.';
		} catch {
			errorMessage = 'Network error while saving profile.';
		} finally {
			saving = false;
		}
	}
</script>

<section class="rounded-xl border border-hairline bg-surface p-4 sm:p-6">
	<div class="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
		<div>
			<h2 class="text-base font-semibold tracking-[-0.01em] text-ink">Profile header</h2>
			<p class="mt-0.5 text-xs text-ink-secondary">
				Update your public identity, bio, avatar URL, and quick social icons.
			</p>
		</div>
		<span class="hidden font-mono text-[11px] text-ink-muted sm:inline">PUT /api/admin/profile</span>
	</div>

	<form onsubmit={handleSubmit} class="flex flex-col gap-5">
		<div class="flex flex-col gap-5 sm:flex-row sm:items-start">
			<PreviewImage
				src={avatarUrl}
				alt={`${displayName || 'Profile'} avatar preview`}
				title={displayName || 'Profile'}
				url=""
				variant="avatar"
				class="h-20 w-20 shrink-0 rounded-xl border border-hairline-strong"
			/>

			<div class="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="profile-name" class="mb-1.5 block text-xs font-medium text-ink-secondary">
						Display Name
					</label>
					<input
						id="profile-name"
						type="text"
						bind:value={displayName}
						maxlength="80"
						required
						class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-obsidian px-3.5 text-base text-ink focus:border-ochre focus:outline-none sm:text-sm"
					/>
				</div>

				<div>
					<label for="profile-avatar" class="mb-1.5 block text-xs font-medium text-ink-secondary">
						Avatar Image URL
					</label>
					<input
						id="profile-avatar"
						type="text"
						bind:value={avatarUrl}
						placeholder="https://... or /previews/avatar.svg"
						class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-obsidian px-3.5 font-mono text-base text-ink focus:border-ochre focus:outline-none sm:text-sm"
					/>
				</div>

				<div class="sm:col-span-2">
					<label for="profile-bio" class="mb-1.5 block text-xs font-medium text-ink-secondary">
						Short Bio
					</label>
					<textarea
						id="profile-bio"
						rows="3"
						bind:value={bio}
						maxlength="280"
						class="w-full rounded-lg border border-hairline bg-obsidian px-3.5 py-2.5 text-base leading-relaxed text-ink focus:border-ochre focus:outline-none sm:text-sm"
					></textarea>
				</div>
			</div>
		</div>

		<div class="border-t border-hairline pt-5">
			<div class="mb-3 flex items-center justify-between gap-2">
				<div>
					<h3 class="text-sm font-medium text-ink">Quick social links</h3>
					<p class="text-xs text-ink-muted">Shown as crisp icon buttons under your bio (max 8).</p>
				</div>
				<button
					type="button"
					onclick={addSocialRow}
					disabled={socials.length >= 8}
					class="h-10 cursor-pointer rounded-lg border border-hairline-strong bg-surface-raised px-3 text-xs font-medium text-ink hover:border-ochre/60 disabled:opacity-40 sm:h-9"
				>
					+ Add social
				</button>
			</div>

			{#if socials.length > 0}
				<div class="flex flex-col gap-2.5">
					{#each socials as social, i (social.uid)}
						<div class="grid grid-cols-1 gap-2 rounded-lg border border-hairline bg-obsidian/70 p-3 sm:grid-cols-[150px_140px_minmax(0,1fr)_auto] sm:items-center sm:p-2.5">
							<div class="flex items-center gap-2">
								<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary sm:h-10 sm:w-10">
									<SocialIcon platform={social.platform} class="h-4 w-4" />
								</span>
								<select
									aria-label={`Social ${i + 1} platform`}
									bind:value={social.platform}
									class="h-11 min-h-11 min-w-0 flex-1 rounded-lg border border-hairline bg-surface px-3 text-base text-ink focus:border-ochre focus:outline-none sm:h-10 sm:min-h-10 sm:text-xs"
								>
									{#each platformOptions as opt (opt.value)}
										<option value={opt.value}>{opt.label}</option>
									{/each}
								</select>
							</div>

							<input
								type="text"
								aria-label={`Social ${i + 1} label`}
								bind:value={social.label}
								placeholder="Label"
								class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-surface px-3.5 text-base text-ink focus:border-ochre focus:outline-none sm:h-10 sm:min-h-10 sm:px-2.5 sm:text-xs"
							/>

							<input
								type="text"
								aria-label={`Social ${i + 1} URL`}
								bind:value={social.url}
								placeholder="https://... or mailto:..."
								class="h-11 min-h-11 w-full rounded-lg border border-hairline bg-surface px-3.5 font-mono text-base text-ink focus:border-ochre focus:outline-none sm:h-10 sm:min-h-10 sm:px-2.5 sm:text-xs"
							/>

							<button
								type="button"
								onclick={() => removeSocialRow(social.uid)}
								aria-label={`Remove social ${i + 1}`}
								class="h-11 w-full cursor-pointer rounded-lg border border-hairline bg-surface px-3 text-xs text-ink-muted hover:border-danger/60 hover:text-red-300 sm:h-10 sm:w-auto"
							>
								Remove
							</button>
						</div>
					{/each}
				</div>
			{:else}
				<p class="rounded-lg border border-dashed border-hairline px-3.5 py-4 text-xs text-ink-muted">
					No social icons added yet.
				</p>
			{/if}
		</div>

		{#if errorMessage}
			<p role="alert" class="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-300">
				{errorMessage}
			</p>
		{/if}

		{#if savedMessage}
			<p role="status" class="rounded-lg border border-ochre/30 bg-ochre/10 px-3 py-2 text-xs text-ochre-bright">
				{savedMessage}
			</p>
		{/if}

		<div class="flex justify-end border-t border-hairline pt-4">
			<button
				type="submit"
				disabled={saving}
				class="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-ochre px-5 text-sm font-semibold text-obsidian transition-colors hover:bg-ochre-bright active:scale-[0.98] disabled:opacity-50 sm:w-auto"
			>
				{saving ? 'Saving...' : 'Save Profile'}
			</button>
		</div>
	</form>
</section>
