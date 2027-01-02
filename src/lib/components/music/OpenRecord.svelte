<script lang="ts">
	import { sineInOut } from 'svelte/easing';
	import { fade, fly } from 'svelte/transition';
	import { onNavigate } from '$app/navigation';
	import { parseAddress } from '$lib/music/browse';
	import type { Album } from '$lib/music/collection';
	import { closeNoteToCrate, openNoteFromCrate } from '$lib/music/flight';
	import { moveTime } from '$lib/music/motion.svelte';
	import { toLabelLines } from '$lib/music/note';
	import { DISC_OUT_TIME, NOTE_LIFT_TIME, SLEEVE_FLIGHT_TIME } from '$lib/music/record-times';
	import { loadTracklists } from '$lib/music/tracklists';
	import NextIcon from '../icons/NextIcon.svelte';
	import PreviousIcon from '../icons/PreviousIcon.svelte';
	import PressingLink from './PressingLink.svelte';
	import SleeveAndDisc from './SleeveAndDisc.svelte';

	type Props = {
		album: Album;
		shownAlbums: Album[];
		onbrowse: (album: Album) => void;
		onclose: () => void;
	};
	let { album, shownAlbums, onbrowse, onclose }: Props = $props();

	const CONTROLS_FADE_TIME = 400;
	const TRACK_TIME = 50;
	const LAST_STAGGERED_TRACK = 14;
	const AFTER_SLASH = /(?<=\/)/;
	const TRACK_STAGGER = (DISC_OUT_TIME - TRACK_TIME) / LAST_STAGGERED_TRACK;

	const { copy } = $derived(album);

	const toTrackDelay = (index: number) =>
		browseStep === 0
			? SLEEVE_FLIGHT_TIME + Math.min(index, LAST_STAGGERED_TRACK) * TRACK_STAGGER
			: 0;

	const place = $derived(shownAlbums.findIndex(({ id }) => id === album.id));
	const previousAlbum = $derived(shownAlbums[place - 1]);
	const nextAlbum = $derived(place === -1 ? undefined : shownAlbums[place + 1]);

	let browseStep = $state<-1 | 0 | 1>(0);
	onNavigate(({ to }) => {
		const albumId = to && parseAddress(to.url.searchParams).albumId;
		if (albumId === nextAlbum?.id) browseStep = 1;
		else if (albumId === previousAlbum?.id) browseStep = -1;
		else browseStep = 0;
	});

	const browseTo = (neighbor: Album | undefined) => neighbor && onbrowse(neighbor);

	function browseOnKey(event: KeyboardEvent) {
		if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
		if (event.key === 'ArrowLeft') browseTo(previousAlbum);
		if (event.key === 'ArrowRight') browseTo(nextAlbum);
	}

	const showFirstTrackOf = (_album: Album) => (tracklist: HTMLElement) => {
		tracklist.scrollTop = 0;
	};

	const focusRecordInCrate = () =>
		document
			.querySelector(`main :not([inert]) > [data-piece="album ${album.id}"]`)
			?.closest('a')
			?.focus({ preventScroll: true });

	type DialogEvent = Event & { currentTarget: HTMLDialogElement };
	const openEvenWhileStillClosing = (event: DialogEvent) => event.currentTarget.showModal();
	const freePageWhileRecordFliesBack = (event: DialogEvent) => {
		event.currentTarget.close();
		focusRecordInCrate();
	};

	const keepOnPageWhilePartsMove = (_node: Element, { duration }: { duration: number }) => ({
		duration
	});
</script>

<dialog
	aria-label="{album.title} by {album.artist}"
	in:keepOnPageWhilePartsMove|global={{ duration: 1 }}
	onintrostart={openEvenWhileStillClosing}
	out:keepOnPageWhilePartsMove|global={{ duration: moveTime(SLEEVE_FLIGHT_TIME) }}
	onoutrostart={freePageWhileRecordFliesBack}
	onkeydown={browseOnKey}
	oncancel={(event) => {
		event.preventDefault();
		onclose();
	}}
>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div
		class="veil"
		onclick={onclose}
		in:fade|global={{ duration: moveTime(300) }}
		out:fade|global={{ duration: moveTime(SLEEVE_FLIGHT_TIME), easing: sineInOut }}
	></div>

	<button
		type="button"
		class="close"
		onclick={onclose}
		out:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}>Put it Back</button
	>

	<div class="object">
		{#key album.id}
			<SleeveAndDisc {album} {browseStep} />
		{/key}
	</div>

	{#if place !== -1}
		<nav
			aria-label="Browse the records"
			in:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}
			out:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}
		>
			<button
				type="button"
				aria-label="Previous record"
				aria-disabled={!previousAlbum}
				onclick={() => browseTo(previousAlbum)}><PreviousIcon /></button
			>

			<span>{place + 1} of {shownAlbums.length}</span>

			<button
				type="button"
				aria-label="Next record"
				aria-disabled={!nextAlbum}
				onclick={() => browseTo(nextAlbum)}><NextIcon /></button
			>
		</nav>
	{/if}

	<div class="details">
		<div
			class="case"
			in:fly|global={{ x: 40, delay: moveTime(100), duration: moveTime(450) }}
			out:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}
		></div>

		<div
			in:fly|global={{ x: 40, delay: moveTime(100), duration: moveTime(450) }}
			out:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}
		>
			<h2 aria-live="polite">{album.title}</h2>

			<p class="artist">{[album.artist, album.originalYear].filter(Boolean).join(' · ')}</p>

			<p class="styles">{album.styles.join(' · ')}</p>

			<PressingLink {copy} />
		</div>

		{#if copy.note}
			<p
				class="note"
				in:openNoteFromCrate|global={{ key: album.id, duration: moveTime(NOTE_LIFT_TIME) }}
				out:closeNoteToCrate|global={{
					key: album.id,
					duration: moveTime(browseStep === 0 ? SLEEVE_FLIGHT_TIME : 0)
				}}
			>
				{#each toLabelLines(copy.note) ?? [copy.note] as line, i (i)}
					<span>{line}</span>
				{/each}
			</p>
		{/if}

		{#await loadTracklists() then tracklists}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				class="tracks"
				role="region"
				aria-label="Tracklist"
				tabindex="0"
				{@attach showFirstTrackOf(album)}
				out:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}
			>
				<ol role="list">
					{#each tracklists[album.id] as { position, title, duration }, i (i)}
						<li
							in:fly|global={{
								x: 24,
								delay: moveTime(toTrackDelay(i)),
								duration: moveTime(TRACK_TIME)
							}}
						>
							<span>{position}</span>

							<div>
								{#each title.split(AFTER_SLASH) as part, j (j)}{part}<wbr />{/each}
							</div>

							<time>{duration}</time>
						</li>
					{/each}
				</ol>
			</div>
		{/await}
	</div>
</dialog>

<style>
	dialog {
		--side: max(2rem, 6vw);
		--gap: 3rem;
		--narrowest-details: 25rem;
		--sleeve-and-disc: 1.5;
		--sleeve: min(
			62dvh,
			max(
				29vw,
				(100vw - 2 * var(--side) - var(--gap) - var(--narrowest-details)) / var(--sleeve-and-disc)
			)
		);
		position: fixed;
		inset: 0;
		z-index: 400;
		display: grid;
		grid-template-columns: calc(var(--sleeve) * var(--sleeve-and-disc)) minmax(0, 32rem);
		gap: var(--gap);
		align-items: center;
		justify-content: center;
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 9dvh var(--side);
		overflow: hidden auto;
		border: 0;
		background: none;
		color: var(--color-ice);
	}

	dialog:not([open]) {
		pointer-events: none;
	}

	dialog::backdrop {
		background: none;
	}

	.veil {
		position: fixed;
		inset: 0;
		background: rgb(2 4 12 / 0.97);
	}

	.close {
		position: fixed;
		top: 1.25rem;
		left: 1.5rem;
		z-index: 3;
		padding: 0.6rem 1.1rem;
		font-weight: 650;
	}

	button {
		border: 1px solid var(--plate-edge);
		border-radius: 4px;
		background: var(--plate-metal);
		box-shadow: var(--plate-up-shadow);
		color: var(--engraving);
		font: inherit;
		cursor: pointer;
	}

	button:hover {
		filter: brightness(1.08);
	}

	button:active {
		box-shadow: var(--plate-down-shadow);
	}

	.object {
		position: relative;
		display: grid;
		grid-area: 1 / 1;
		width: var(--sleeve);
	}

	nav {
		--below-sleeve: 1.4rem;
		z-index: 2;
		display: flex;
		grid-area: 1 / 1;
		gap: 1.2rem;
		align-items: center;
		justify-content: center;
		width: var(--sleeve);
		translate: 0 calc(var(--sleeve) / 2 + var(--below-sleeve) + 50%);
	}

	nav span {
		min-width: 6.5rem;
		text-align: center;
	}

	nav button {
		display: grid;
		place-items: center;
		width: 3.2rem;
		height: 2.8rem;
	}

	[aria-disabled='true'] {
		opacity: 0.4;
		cursor: default;
	}

	.details {
		--wood: 1.1rem;
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		max-height: 82dvh;
		padding: calc(var(--wood) + 1.1rem) calc(var(--wood) + 1.3rem);
		color: var(--engraving);
	}

	.details :global(:focus-visible) {
		outline-color: var(--focus-on-metal);
	}

	.case {
		position: absolute;
		inset: 0;
		z-index: -1;
		border-radius: 4px;
		background: var(--walnut-case);
		box-shadow: 0 14px 34px rgb(0 0 0 / 0.7);
	}

	.case::before {
		content: '';
		position: absolute;
		inset: var(--wood);
		border-radius: 2px;
		background: var(--faceplate-metal);
		box-shadow: var(--faceplate-edge);
	}

	h2 {
		margin: 0;
		font: 400 clamp(1.2rem, 1.9vw, 1.7rem) / 1.3 var(--font-dial-text);
		text-shadow: 0 1px 0 rgb(255 255 255 / 0.6);
		text-wrap: balance;
	}

	.artist {
		margin: 0.5rem 0 0;
		font: 400 1.45rem/1.2 var(--font-script);
	}

	.styles {
		margin: 0.3rem 0 0;
		font-size: 0.9rem;
	}

	.note {
		flex: none;
		align-self: center;
		max-width: 26rem;
		margin: 0 0 0.9rem;
		padding: 0.6rem 1.2rem;
		border-radius: 3px;
		background: var(--color-amber);
		box-shadow: 0 2px 5px rgb(0 0 0 / 0.45);
		color: var(--color-space-950);
		font: 700 1.7rem / 1.05 var(--font-note);
		text-align: center;
		transform: rotate(-1.2deg);
	}

	.note span {
		display: block;
	}

	.tracks {
		--room-for-scrollbar: 1.1rem;
		min-height: 0;
		margin-right: calc(-1 * var(--room-for-scrollbar));
		padding-right: var(--room-for-scrollbar);
		overflow: hidden auto;
		scrollbar-color: #6d675c transparent;
		scrollbar-width: thin;
	}

	ol {
		margin: 0;
		padding: 0;
		font-size: 0.94rem;
		list-style: none;
	}

	ol li {
		display: flex;
		gap: 0.8rem;
		padding: 0.36rem 0;
	}

	ol li + li {
		border-top: 2px solid rgb(29 25 18 / 0.65);
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.85);
	}

	ol span {
		flex: none;
		min-width: 2.4rem;
	}

	time {
		margin-left: auto;
	}

	@media (max-height: 600px) {
		dialog {
			align-items: start;
			padding-top: 4.5rem;
		}

		nav {
			translate: 0 calc(var(--sleeve) + var(--below-sleeve));
		}

		.details {
			max-height: none;
		}

		.tracks {
			overflow: visible;
		}
	}

	@media (max-width: 760px) {
		dialog {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.5rem;
			align-items: start;
			align-content: start;
			padding: 4.5rem 1.2rem 2rem;
		}

		.object {
			--sleeve: 58vw;
			justify-self: center;
			translate: -16% 0;
		}

		nav {
			position: fixed;
			top: 1.25rem;
			right: 1.2rem;
			z-index: 3;
			gap: 0.6rem;
			width: auto;
			translate: none;
		}

		nav span {
			position: absolute;
			clip-path: inset(50%);
		}

		.details {
			--wood: 0.7rem;
			max-height: none;
		}

		.tracks {
			overflow: visible;
		}
	}
</style>
