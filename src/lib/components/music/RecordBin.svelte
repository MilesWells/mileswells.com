<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { Spring } from 'svelte/motion';
	import { fade } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { toPath, type Address, type Crate } from '$lib/music/browse';
	import type { Album } from '$lib/music/collection';
	import { receiveSleeve, sendSleeve } from '$lib/music/flight';
	import { motion, moveTime } from '$lib/music/motion.svelte';
	import NextIcon from '../icons/NextIcon.svelte';
	import PreviousIcon from '../icons/PreviousIcon.svelte';
	import NoteTag from './NoteTag.svelte';
	import Sleeve from './Sleeve.svelte';

	let { crate, address }: { crate: Crate; address: Address } = $props();

	const SHUFFLE_TIME = 700;
	const PIXELS_PER_RECORD = 70;
	const WHEEL_PER_RECORD = 60;
	const RECORDS_BEHIND = 9;
	const RECORDS_FLIPPED = 2;

	const STEPS: Record<string, number> = {
		ArrowRight: 1,
		ArrowDown: 1,
		ArrowLeft: -1,
		ArrowUp: -1,
		PageDown: 5,
		PageUp: -5,
		Home: -Infinity,
		End: Infinity
	};

	const linkedAlbumId = untrack(() => address.albumId);
	let frontAlbumId = $state(linkedAlbumId);
	let isShuffling = $state(false);
	let stage: HTMLElement;

	let haveFirstRecordsEntered = $state(false);
	onMount(() => (haveFirstRecordsEntered = true));

	const albums = $derived(crate.albums);
	const front = $derived(
		Math.max(
			0,
			albums.findIndex((album) => album.id === frontAlbumId)
		)
	);
	const frontAlbum = $derived(albums[front]);

	const spring = new Spring(0, { stiffness: 0.11, damping: 0.62 });

	let dragOffset = $state(0);

	const springOffset = $derived(spring.current - spring.target);
	const position = $derived(front + dragOffset + springOffset);

	const visible = $derived.by(() => {
		const first = Math.max(0, Math.ceil(position - RECORDS_FLIPPED));
		return albums
			.slice(first, Math.floor(position + RECORDS_BEHIND) + 1)
			.map((album, i) => ({ album, index: first + i }));
	});

	const sectionName = ({ artist, originalYear }: Album) =>
		address.grouping === 'decade' ? String(originalYear ?? 'Year unknown') : artist;

	const sections = $derived.by(() => {
		const found: { name: string; start: number; count: number }[] = [];
		albums.forEach((album, start) => {
			const name = sectionName(album);
			const last = found.at(-1);
			if (last?.name === name) last.count++;
			else found.push({ name, start, count: 1 });
		});
		return found;
	});
	const currentSection = $derived(sections.findLast(({ start }) => start <= front));

	const clamp = (index: number) => Math.max(0, Math.min(albums.length - 1, index));

	function moveTo(place: number) {
		const index = clamp(Math.round(place));
		spring.set(spring.target + place - (front + dragOffset), { instant: motion.isReduced });
		frontAlbumId = albums[index].id;
		dragOffset = place - index;
	}

	const focusFrontRecord = () => stage.querySelector<HTMLElement>('[tabindex="0"]')?.focus();

	async function flipTo(index: number) {
		const hadFocus = stage.contains(document.activeElement);
		moveTo(clamp(index));
		await tick();
		if (hadFocus) focusFrontRecord();
	}

	async function settleOnFrontRecordAfterDrag() {
		moveTo(front);
		await tick();
		focusFrontRecord();
	}

	const albumIds = $derived(albums.map((album) => album.id).join());
	let isFirstListOfAlbums = true;
	$effect(() => {
		void albumIds;
		if (isFirstListOfAlbums) {
			isFirstListOfAlbums = false;
			return;
		}
		return slideRecordsToTheirNewPlaces();
	});

	function slideRecordsToTheirNewPlaces() {
		isShuffling = true;
		const timer = setTimeout(() => (isShuffling = false), SHUFFLE_TIME);
		return () => clearTimeout(timer);
	}

	function tipBehindFront(distance: number) {
		return {
			transform: `translateY(${-distance * 5.2}%) translateZ(${-distance * 46}px) rotateX(${Math.min(1, distance) * 9}deg)`,
			opacity: 1 - Math.max(0, distance - 6) / 3,
			brightness: 1 - Math.min(0.5, distance * 0.065)
		};
	}

	function tipFlippedForward(distance: number) {
		return {
			transform: `translateY(${-distance * 16}%) translateZ(${-distance * 40}px) rotateX(${Math.max(-88, distance * 88)}deg)`,
			opacity: Math.max(0, 1 - Math.max(0, -distance - 0.55) * 2.6),
			brightness: 1
		};
	}

	const tip = (distance: number) =>
		distance >= 0 ? tipBehindFront(distance) : tipFlippedForward(distance);

	let drag: { x: number; y: number; start: number; hasMoved: boolean } | null = null;
	let wasDragged = false;

	function startDrag(event: PointerEvent) {
		if (event.button !== 0) return;
		drag = { x: event.clientX, y: event.clientY, start: front, hasMoved: false };
		wasDragged = false;
	}

	function moveDrag(event: PointerEvent) {
		if (!drag) return;
		const distance = event.clientY - drag.y + (drag.x - event.clientX);
		drag.hasMoved ||= Math.abs(distance) > 6;
		if (!drag.hasMoved) return;
		wasDragged = true;
		const place = drag.start + distance / PIXELS_PER_RECORD;
		moveTo(Math.max(-0.4, Math.min(albums.length - 0.6, place)));
	}

	function endDrag() {
		if (drag?.hasMoved) settleOnFrontRecordAfterDrag();
		drag = null;
	}

	function openFrontRecordOrFlipTo(event: MouseEvent, index: number) {
		const isKeyPress = event.detail === 0;
		const endsDrag = wasDragged && !isKeyPress;
		if (endsDrag || index !== front) event.preventDefault();
		if (!endsDrag) flipTo(index);
	}

	function flipOnWheel(node: HTMLElement) {
		let scrolled = 0;
		const onWheel = (event: WheelEvent) => {
			if (event.ctrlKey) return;
			event.preventDefault();
			scrolled += event.deltaY + event.deltaX;
			const records = Math.trunc(scrolled / WHEEL_PER_RECORD);
			if (records === 0) return;
			scrolled -= records * WHEEL_PER_RECORD;
			flipTo(front + Math.max(-3, Math.min(3, records)));
		};
		node.addEventListener('wheel', onWheel, { passive: false });
		return () => node.removeEventListener('wheel', onWheel);
	}

	function flipOnKey(event: KeyboardEvent) {
		const isElsewhere = (event.target as Element).closest?.('input, select, dialog');
		const step = STEPS[event.key];
		if (!step || isElsewhere || event.ctrlKey || event.altKey || event.metaKey) return;
		event.preventDefault();
		flipTo(front + step);
	}

	const keepInView = (isCurrent: boolean) => (node: HTMLElement) => {
		if (!isCurrent) return;
		const list = node.parentElement!;
		list.scrollTo({
			left: node.offsetLeft - (list.clientWidth - node.offsetWidth) / 2,
			behavior: motion.isReduced ? 'auto' : 'smooth'
		});
	};
</script>

<svelte:window
	onkeydown={flipOnKey}
	onpointermove={moveDrag}
	onpointerup={endDrag}
	onpointercancel={endDrag}
/>

<section aria-label={crate.name} out:fade|global={{ duration: moveTime(300) }}>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="stage"
		data-shuffling={isShuffling && !motion.isReduced}
		bind:this={stage}
		{@attach flipOnWheel}
		onpointerdown={startDrag}
	>
		{#each visible as { album, index } (album.id)}
			{@const distance = index - position}
			{@const { transform, opacity, brightness } = tip(distance)}

			<a
				class="record"
				href={resolve(toPath({ ...address, albumId: album.id }))}
				draggable="false"
				style:transform
				style:opacity
				style:filter="brightness({brightness})"
				style:z-index={100 - Math.round(distance * 2)}
				style:pointer-events={opacity < 0.3 ? 'none' : 'auto'}
				tabindex={index === front ? 0 : -1}
				aria-label="{album.artist}, {album.title}"
				onclick={(event) => openFrontRecordOrFlipTo(event, index)}
			>
				{#if address.albumId !== album.id}
					<div
						in:receiveSleeve|global={{
							key: album.id,
							appearanceOrder: haveFirstRecordsEntered ? undefined : index
						}}
						out:sendSleeve|global={{ key: album.id }}
					>
						<Sleeve {album} sizes="(max-width: 640px) 72vw, 430px"><NoteTag {album} /></Sleeve>
					</div>
				{/if}
			</a>
		{/each}

		<div class="front-board">
			<b>{crate.name}</b>
		</div>
	</div>

	<div class="caption">
		<button type="button" aria-label="Previous record" onclick={() => flipTo(front - 1)}
			><PreviousIcon /></button
		>

		<p aria-live="polite">
			<b>{frontAlbum.title}</b>

			<span>{[frontAlbum.artist, frontAlbum.originalYear].filter(Boolean).join(' · ')}</span>
		</p>

		<button type="button" aria-label="Next record" onclick={() => flipTo(front + 1)}
			><NextIcon /></button
		>
	</div>

	<nav aria-label="Jump to">
		{#each sections as section (section.start)}
			<button
				type="button"
				aria-current={section === currentSection ? 'true' : undefined}
				{@attach keepInView(section === currentSection)}
				onclick={() => flipTo(section.start)}
			>
				{section.name}

				{#if section.count > 1}
					<small>{section.count}</small>
				{/if}
			</button>
		{/each}
	</nav>
</section>

<style>
	section {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
	}

	button {
		color: var(--color-ice);
		font: inherit;
		cursor: pointer;
	}

	.stage {
		--record: min(46dvh, 72vw, 430px);
		position: relative;
		display: grid;
		flex: 1;
		align-items: end;
		justify-items: center;
		min-height: 0;
		perspective: 1100px;
		perspective-origin: 50% 12%;
		clip-path: inset(-200px -100vw 0);
		cursor: grab;
		touch-action: none;
		user-select: none;
	}

	.stage:active {
		cursor: grabbing;
	}

	.record {
		grid-area: 1 / 1;
		width: var(--record);
		margin-bottom: 26px;
		aspect-ratio: 1;
		cursor: inherit;
		transform-origin: 50% 100%;
		will-change: transform;
	}

	[data-shuffling='true'] .record {
		transition:
			transform 0.65s cubic-bezier(0.3, 1.2, 0.4, 1),
			opacity 0.4s;
	}

	.front-board {
		z-index: 300;
		display: grid;
		grid-area: 1 / 1;
		place-items: center;
		width: calc(var(--record) * 1.22);
		height: 74px;
		border: 1px solid color-mix(in srgb, var(--color-azure) 50%, transparent);
		border-bottom-width: 4px;
		border-radius: 6px;
		background: var(--crate-board);
		box-shadow:
			0 -14px 30px rgb(4 8 22 / 0.65),
			0 24px 50px color-mix(in srgb, var(--color-cobalt) 28%, transparent);
		pointer-events: none;
	}

	.front-board b {
		padding: 0.25rem 1.3rem;
		border-radius: 3px;
		background: var(--color-amber);
		color: var(--color-space-950);
		font: 700 1.05rem var(--font-display);
	}

	.caption {
		display: flex;
		gap: 1rem;
		align-items: center;
		justify-content: center;
		padding: 1.1rem 1rem 0.6rem;
	}

	.caption p {
		display: grid;
		gap: 0.15rem;
		width: min(26rem, 60vw);
		margin: 0;
		text-align: center;
	}

	.caption b {
		overflow: hidden;
		font: 650 1.25rem var(--font-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.caption button {
		display: grid;
		place-items: center;
		width: 2.9rem;
		height: 2.9rem;
		border: 0;
		border-radius: 50%;
		background: var(--spun-metal);
		box-shadow: var(--button-up-shadow);
		color: var(--engraving);
	}

	.caption button:hover {
		filter: brightness(1.12);
	}

	.caption button:active {
		box-shadow: var(--button-down-shadow);
		scale: 0.95;
	}

	nav {
		position: relative;
		display: flex;
		gap: 3px;
		align-items: end;
		padding: 0.6rem 1.5rem 0;
		border-bottom: 5px solid #1b2c63;
		overflow-x: auto;
		scrollbar-width: none;
	}

	nav button {
		flex: none;
		padding: 0.45rem 0.8rem;
		border: 0;
		border-radius: 7px 7px 0 0;
		background: var(--crate-board);
		box-shadow: inset 0 1px 0 rgb(207 232 255 / 0.28);
		font-size: 0.9rem;
		transition: padding 0.2s;
	}

	nav button:hover {
		padding-bottom: 0.65rem;
	}

	nav button:focus-visible {
		outline-offset: -3px;
	}

	nav button:first-child {
		margin-left: auto;
	}

	nav button:last-child {
		margin-right: auto;
	}

	nav button[aria-current] {
		padding-bottom: 0.75rem;
		background: linear-gradient(#ffd0a0, var(--color-amber) 45%, #e88f3f);
		color: var(--color-space-950);
		font-weight: 650;
	}

	@media (max-height: 600px) {
		.stage {
			--record: min(11rem, 72vw);
		}
	}

	@media (max-width: 640px) and (min-height: 601px) {
		.stage {
			--record: min(38dvh, 72vw);
		}
	}
</style>
