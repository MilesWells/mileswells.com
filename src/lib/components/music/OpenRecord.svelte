<script lang="ts">
	import { flushSync } from 'svelte';
	import { cubicInOut, quadOut, sineInOut } from 'svelte/easing';
	import { fade, fly, type EasingFunction } from 'svelte/transition';
	import { onNavigate } from '$app/navigation';
	import { parseAddress } from '$lib/music/browse';
	import type { Album, Format } from '$lib/music/collection';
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
	import Sleeve from './Sleeve.svelte';

	let { album, onclose }: { album: Album; onclose: () => void } = $props();

	const FORMAT_NAMES: Record<Format, string> = { vinyl: 'Vinyl', cd: 'CD' };
	const CONTROLS_FADE_TIME = 400;
	const TRACK_TIME = 50;
	const LAST_STAGGERED_TRACK = 14;
	const TRACK_STAGGER = (DISC_OUT_TIME - TRACK_TIME) / LAST_STAGGERED_TRACK;

	const notedCopyIndex = $derived(
		Math.max(
			0,
			album.copies.findIndex((copy) => copy.note)
		)
	);
	let copyIndex = $derived(notedCopyIndex);
	const copy = $derived(album.copies[copyIndex]);

	type Stage = 'sleeve flies' | 'disc is out' | 'disc returns';
	let stage = $state<Stage>('sleeve flies');

	let reportDiscInSleeve: (() => void) | undefined;

	onNavigate(({ to }) => {
		const isPutBack =
			to?.route.id === '/sweet-tunes' && parseAddress(to.url.searchParams).albumId !== album.id;
		if (!isPutBack) return;
		const isDiscOut = stage === 'disc is out';
		const discInSleeve = new Promise<void>((resolve) => (reportDiscInSleeve = resolve));
		flushSync(() => {
			if (isDiscOut) stage = 'disc returns';
			showNoteSoItCanFlyBack();
		});
		if (isDiscOut) return discInSleeve;
	});

	const showNoteSoItCanFlyBack = () => (copyIndex = notedCopyIndex);

	type DialogEvent = Event & { currentTarget: HTMLDialogElement };
	const openEvenWhileStillClosing = (event: DialogEvent) => event.currentTarget.showModal();
	const freePageWhileRecordFliesBack = (event: DialogEvent) => {
		event.currentTarget.close();
		stage = 'sleeve flies';
	};

	const keepOnPageWhilePartsMove = (_node: Element, { duration }: { duration: number }) => ({
		duration
	});

	const isAnotherDiscOut = (disc: Element) =>
		disc.parentElement!.querySelector(':scope > .disc') !== disc;

	type Slide = { duration: number; easing: EasingFunction };
	const slideDisc = (disc: Element, { duration, easing }: Slide) => ({
		delay: moveTime(isAnotherDiscOut(disc) ? DISC_RETURN_TIME : 0),
		duration: moveTime(duration),
		easing,
		css: (t: number, u: number) =>
			`opacity: ${t === 0 ? 0 : 1}; transform: translateX(calc(${-u} * var(--way-out-of-sleeve)))`
	});

	const rollDisc = (roll: Element, slide: Slide) => ({
		...slideDisc(roll.parentElement!, slide),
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
	<div
		class="veil"
		in:fade|global={{ duration: moveTime(300) }}
		out:fade|global={{ duration: moveTime(SLEEVE_FLIGHT_TIME), easing: sineInOut }}
	></div>

	<button
		type="button"
		class="close"
		onclick={onclose}
		out:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}>Put it back</button
	>

	<div class="object">
		{#if stage === 'disc is out'}
			{#key copyIndex}
				<div
					class="disc"
					data-format={copy.format}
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
			{/key}
		{/if}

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
			in:fly|global={{ x: 40, delay: moveTime(100), duration: moveTime(450) }}
			out:fade|global={{ duration: moveTime(CONTROLS_FADE_TIME) }}
		>
			<h2>{album.title}</h2>

			<p class="artist">{[album.artist, album.originalYear].filter(Boolean).join(' · ')}</p>

			<p class="styles">{album.styles.join(' · ')}</p>

			<ul role="list" class="copies" aria-label="Copies">
				{#each album.copies as { format, pressingYear, label, formatDetails }, i (i)}
					<li>
						<button type="button" aria-pressed={i === copyIndex} onclick={() => (copyIndex = i)}>
							<b>{FORMAT_NAMES[format]}</b>
							{pressingYear ?? 'Year unknown'} · {label}

							<small>{formatDetails}</small>
						</button>
					</li>
				{/each}
			</ul>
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

		{#if stage !== 'sleeve flies'}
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
									delay: moveTime(Math.min(i, LAST_STAGGERED_TRACK) * TRACK_STAGGER),
									duration: moveTime(TRACK_TIME)
								}}
							>
								<span>{position}</span>

								{title}

								<time>{duration}</time>
							</li>
						{/each}
					</ol>
				</div>
			{/await}
		{/if}
	</div>
</dialog>

<style>
	dialog {
		position: fixed;
		inset: 0;
		z-index: 400;
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
		gap: 3rem;
		align-items: center;
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 9dvh max(2rem, 6vw);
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
		background: rgb(4 8 22 / 0.94);
	}

	button {
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	.close {
		position: fixed;
		top: 1.25rem;
		right: 1.5rem;
		z-index: 3;
		padding: 0.6rem 1.1rem;
		border: 1px solid #4f493d;
		border-radius: 4px;
		background: url('$lib/music/brushed-metal.svg'), linear-gradient(#ece8de, #b9b3a6);
		box-shadow:
			inset 0 1px 0 #fff,
			0 3px 6px rgb(0 0 0 / 0.6);
		color: var(--engraving);
		font-weight: 650;
	}

	.close:hover {
		filter: brightness(1.08);
	}

	.close:active {
		box-shadow: inset 0 3px 6px rgb(0 0 0 / 0.5);
	}

	.object {
		position: relative;
		justify-self: center;
		width: min(29vw, 62dvh);
		translate: -18% 0;
	}

	.sleeve {
		position: relative;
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

	.disc[data-format='cd'] {
		--way-out-of-sleeve: calc(51 / 78 * 100%);
		top: 11%;
		left: 62%;
		width: 78%;
	}

	.details {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		height: 82dvh;
	}

	h2 {
		margin: 0;
		font: 700 clamp(1.6rem, 3vw, 2.6rem) / 1.1 var(--font-display);
		text-wrap: balance;
	}

	.artist {
		margin: 0.5rem 0 0;
		font-size: 1.1rem;
	}

	.styles {
		margin: 0.3rem 0 0;
		color: var(--color-cyan);
		font-size: 0.9rem;
	}

	.copies {
		display: grid;
		gap: 0.4rem;
		margin: 1.1rem 0;
		padding: 0;
		list-style: none;
	}

	.copies button {
		position: relative;
		width: 100%;
		padding: 0.55rem 0.8rem 0.55rem 1.6rem;
		border: 1px solid color-mix(in srgb, var(--color-azure) 30%, transparent);
		border-radius: 3px;
		background: var(--dial-glass);
		font-size: 0.92rem;
		text-align: left;
	}

	.copies button::before {
		content: '';
		position: absolute;
		inset: 0.7rem auto 0.7rem 0.7rem;
		width: 2px;
		background: color-mix(in srgb, var(--color-azure) 35%, transparent);
	}

	.copies button:hover {
		border-color: var(--color-azure);
	}

	.copies button[aria-pressed='true'] {
		border-color: var(--color-azure);
		box-shadow: inset 0 0 22px rgb(47 91 234 / 0.6);
		text-shadow: var(--dial-text-glow);
	}

	.copies button[aria-pressed='true']::before {
		background: #ff5b45;
		box-shadow: 0 0 7px #ff5b45;
	}

	.copies small {
		display: block;
		margin-top: 0.1rem;
		font-size: 0.8rem;
	}

	.note {
		align-self: start;
		max-width: 26rem;
		margin: 0 0 1.1rem;
		padding: 0.6rem 1.2rem;
		border-radius: 3px;
		background: var(--color-amber);
		color: var(--color-space-950);
		font: 700 1.7rem / 1.05 var(--font-note);
		text-align: center;
		transform: rotate(-1.2deg);
	}

	.note span {
		display: block;
	}

	.tracks {
		min-height: 0;
		overflow: hidden auto;
		scrollbar-color: var(--color-cobalt) transparent;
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
		border-top: 1px solid color-mix(in srgb, var(--color-azure) 18%, transparent);
	}

	ol span {
		flex: none;
		min-width: 2.4rem;
	}

	ol span,
	time {
		opacity: 0.8;
	}

	time {
		margin-left: auto;
	}

	@media (max-height: 600px) {
		dialog {
			align-items: start;
		}

		.details {
			height: auto;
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
			width: 58vw;
			translate: -16% 0;
		}

		.details {
			height: auto;
		}

		.tracks {
			overflow: visible;
		}
	}
</style>
