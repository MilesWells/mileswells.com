<script lang="ts">
	import { flushSync } from 'svelte';
	import { cubicInOut, quadOut, sineInOut } from 'svelte/easing';
	import { fade, fly, type EasingFunction } from 'svelte/transition';
	import { onNavigate } from '$app/navigation';
	import { parseAddress } from '$lib/music/browse';
	import type { Album } from '$lib/music/collection';
	import { CLOSE_UP_SIZES } from '$lib/music/covers';
	import {
		closeNoteToCrate,
		closeSleeveToCrate,
		openNoteFromCrate,
		openSleeveFromCrate
	} from '$lib/music/flight';
	import { moveTime } from '$lib/music/motion.svelte';
	import { toLabelLines } from '$lib/music/note';
	import {
		DISC_OUT_TIME,
		DISC_RETURN_TIME,
		NOTE_LIFT_TIME,
		SLEEVE_FLIGHT_TIME
	} from '$lib/music/record-times';
	import { loadTracklists } from '$lib/music/tracklists';
	import Disc from './Disc.svelte';
	import PressingLink from './PressingLink.svelte';
	import Sleeve from './Sleeve.svelte';

	let { album, onclose }: { album: Album; onclose: () => void } = $props();

	const CONTROLS_FADE_TIME = 400;
	const TRACK_TIME = 50;
	const LAST_STAGGERED_TRACK = 14;
	const AFTER_SLASH = /(?<=\/)/;
	const TRACK_STAGGER = (DISC_OUT_TIME - TRACK_TIME) / LAST_STAGGERED_TRACK;

	const { copy } = $derived(album);

	type Stage = 'sleeve flies' | 'disc is out' | 'disc returns';
	let stage = $state<Stage>('sleeve flies');

	let reportDiscInSleeve: (() => void) | undefined;

	onNavigate(({ to }) => {
		const isPutBack =
			to?.route.id === '/sweet-tunes' && parseAddress(to.url.searchParams).albumId !== album.id;
		if (!isPutBack || stage !== 'disc is out') return;
		const discInSleeve = new Promise<void>((resolve) => (reportDiscInSleeve = resolve));
		flushSync(() => (stage = 'disc returns'));
		return discInSleeve;
	});

	type DialogEvent = Event & { currentTarget: HTMLDialogElement };
	const openEvenWhileStillClosing = (event: DialogEvent) => event.currentTarget.showModal();
	const freePageWhileRecordFliesBack = (event: DialogEvent) => {
		event.currentTarget.close();
		stage = 'sleeve flies';
	};

	const keepOnPageWhilePartsMove = (_node: Element, { duration }: { duration: number }) => ({
		duration
	});

	type Slide = { duration: number; easing: EasingFunction };
	const slideDisc = (_disc: Element, { duration, easing }: Slide) => ({
		duration: moveTime(duration),
		easing,
		css: (t: number, u: number) =>
			`opacity: ${t === 0 ? 0 : 1}; transform: translateX(calc(${-u} * var(--way-out-of-sleeve)))`
	});

	const rollDisc = (roll: Element, slide: Slide) => ({
		...slideDisc(roll, slide),
		css: (_t: number, u: number) => `transform: rotate(${-u * 200}deg)`
	});
</script>

<dialog
	aria-label="{album.title} by {album.artist}"
	in:keepOnPageWhilePartsMove|global={{ duration: 1 }}
	onintrostart={openEvenWhileStillClosing}
	out:keepOnPageWhilePartsMove|global={{ duration: moveTime(SLEEVE_FLIGHT_TIME) }}
	onoutrostart={freePageWhileRecordFliesBack}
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
		<div class="disc-in-sight" data-format={copy.format}>
			{#if stage === 'disc is out'}
				<div
					class="disc"
					in:slideDisc|global={{ duration: DISC_OUT_TIME, easing: quadOut }}
					out:slideDisc|global={{ duration: DISC_RETURN_TIME, easing: cubicInOut }}
					onoutroend={() => reportDiscInSleeve?.()}
				>
					<div
						in:rollDisc|global={{ duration: DISC_OUT_TIME, easing: quadOut }}
						out:rollDisc|global={{ duration: DISC_RETURN_TIME, easing: cubicInOut }}
					>
						<Disc {album} format={copy.format} />
					</div>
				</div>
			{/if}
		</div>

		<div
			class="sleeve"
			in:openSleeveFromCrate|global={{
				key: album.id,
				duration: moveTime(SLEEVE_FLIGHT_TIME)
			}}
			onintroend={() => (stage = 'disc is out')}
			out:closeSleeveToCrate|global={{
				key: album.id,
				duration: moveTime(SLEEVE_FLIGHT_TIME)
			}}
		>
			<Sleeve {album} sizes={CLOSE_UP_SIZES} loadsFirst isCloseUp />
		</div>
	</div>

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
			<h2>{album.title}</h2>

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
					duration: moveTime(SLEEVE_FLIGHT_TIME)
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
				out:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}
			>
				<ol role="list">
					{#each tracklists[album.id] as { position, title, duration }, i (i)}
						<li
							in:fly|global={{
								x: 24,
								delay: moveTime(
									SLEEVE_FLIGHT_TIME + Math.min(i, LAST_STAGGERED_TRACK) * TRACK_STAGGER
								),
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
		position: fixed;
		inset: 0;
		z-index: 400;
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

	button {
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	.close {
		position: fixed;
		top: 1.25rem;
		left: 1.5rem;
		z-index: 3;
		padding: 0.6rem 1.1rem;
		border: 1px solid var(--plate-edge);
		border-radius: 4px;
		background: var(--plate-metal);
		box-shadow: var(--plate-up-shadow);
		color: var(--engraving);
		font-weight: 650;
	}

	.close:hover {
		filter: brightness(1.08);
	}

	.close:active {
		box-shadow: var(--plate-down-shadow);
	}

	.object {
		position: relative;
		width: var(--sleeve);
	}

	.sleeve {
		position: relative;
	}

	.disc-in-sight {
		position: absolute;
		inset: 0;
	}

	.disc {
		--way-out-of-sleeve: calc(50 / 96 * 100%);
		position: absolute;
		top: 2%;
		left: 52%;
		width: 96%;
		overflow: clip;
		overflow-clip-margin: 3.25rem;
	}

	.disc-in-sight[data-format='cd'] {
		--cover-width: calc(12 / 13.7 * 100%);
		--cover-left: calc(1.45 / 13.7 * 100%);
		clip-path: inset(-100vmax -100vmax -100vmax calc(var(--cover-left) + var(--cover-width)));
	}

	.disc-in-sight[data-format='cd'] .disc {
		--way-out-of-sleeve: 52%;
		left: calc(var(--cover-left) + var(--cover-width) * 0.52);
		width: var(--cover-width);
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

		.details {
			--wood: 0.7rem;
			max-height: none;
		}

		.tracks {
			overflow: visible;
		}
	}
</style>
