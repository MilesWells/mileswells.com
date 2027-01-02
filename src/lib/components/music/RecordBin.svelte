<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import { Spring } from 'svelte/motion';
	import { fade } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { SMALLEST_COVER_IS_ENOUGH } from '$lib/music/albums';
	import { LAYERS_BETWEEN_NEIGHBORS } from '$lib/music/arrangement';
	import { toPath, type Address, type Crate } from '$lib/music/browse';
	import type { Album } from '$lib/music/collection';
	import { loadCloseUpCoverOnPressOrRestingFocus } from '$lib/music/covers';
	import { returnSleeveToCrate, takeSleeveOutOfCrate } from '$lib/music/flight';
	import { motion, moveTime } from '$lib/music/motion.svelte';
	import { SLEEVE_FLIGHT_TIME } from '$lib/music/record-times';
	import { tuner } from '$lib/music/tuner.svelte';
	import NextIcon from '../icons/NextIcon.svelte';
	import PreviousIcon from '../icons/PreviousIcon.svelte';
	import AllCratesLink from './AllCratesLink.svelte';
	import CrateFront from './CrateFront.svelte';
	import CrateWalls from './CrateWalls.svelte';
	import NoteTag from './NoteTag.svelte';
	import Sleeve from './Sleeve.svelte';

	let { crate, address }: { crate: Crate; address: Address } = $props();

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
	let stage: HTMLElement;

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

	const toDistance = (index: number) =>
		Math.max(-RECORDS_FLIPPED, Math.min(RECORDS_BEHIND, index - position));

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
		void spring.set(spring.target + place - (front + dragOffset), { instant: motion.isReduced });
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

	function tipBehindFront(distance: number) {
		return {
			transform: `translateY(${-distance * 5.2}%) translateZ(${-distance * 46}px) rotateX(${Math.min(1, distance) * 9}deg)`,
			opacity: 1 - Math.max(0, distance - 6) / 3,
			shade: Math.min(0.5, distance * 0.065)
		};
	}

	function tipFlippedForward(distance: number) {
		return {
			transform: `translateY(${-distance * 16}%) translateZ(${-distance * 40}px) rotateX(${Math.max(-88, distance * 88)}deg)`,
			opacity: Math.max(0, 1 - Math.max(0, -distance - 0.55) * 2.6),
			shade: 0
		};
	}

	const tip = (distance: number) =>
		distance >= 0 ? tipBehindFront(distance) : tipFlippedForward(distance);

	const settle = () => moveTo(front);

	$effect.pre(() => {
		tuner.crate = { albums, front, target: front + dragOffset, position, moveTo, settle };
	});
	onDestroy(() => {
		if (tuner.crate?.moveTo === moveTo) tuner.crate = null;
	});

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
		if (drag?.hasMoved) void settleOnFrontRecordAfterDrag();
		drag = null;
	}

	function openFrontRecordOrFlipTo(event: MouseEvent, index: number) {
		const isKeyPress = event.detail === 0;
		const endsDrag = wasDragged && !isKeyPress;
		if (endsDrag || index !== front) event.preventDefault();
		if (!endsDrag) void flipTo(index);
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
			void flipTo(front + Math.max(-3, Math.min(3, records)));
		};
		node.addEventListener('wheel', onWheel, { passive: false });
		return () => node.removeEventListener('wheel', onWheel);
	}

	function flipOnKey(event: KeyboardEvent) {
		const isElsewhere = event.target instanceof Element && event.target.closest('input, dialog');
		const step = STEPS[event.key];
		if (!step || isElsewhere || event.ctrlKey || event.altKey || event.metaKey) return;
		event.preventDefault();
		void flipTo(front + step);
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
	<div class="way-out"><AllCratesLink {address} /></div>

	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="stage"
		data-moves-as-one
		bind:this={stage}
		{@attach flipOnWheel}
		onpointerdown={startDrag}
	>
		<div class="crate">
			<CrateWalls {crate} />

			<CrateFront {crate} />
		</div>

		{#each albums as album, index (album.id)}
			{@const distance = toDistance(index)}
			{@const { transform, opacity, shade } = tip(distance)}

			<a
				class="record"
				data-piece="album {album.id}"
				href={resolve(toPath({ ...address, albumId: album.id }))}
				draggable="false"
				style:transform
				style:opacity
				style:--shade={shade}
				style:--sleeve-shadow={opacity === 0 ? '0 0 transparent' : undefined}
				style:z-index={(albums.length - index) * LAYERS_BETWEEN_NEIGHBORS}
				style:visibility={opacity === 0 ? 'hidden' : 'visible'}
				style:pointer-events={opacity < 0.3 ? 'none' : 'auto'}
				tabindex={index === front ? 0 : -1}
				aria-label="{album.artist}, {album.title}"
				{@attach loadCloseUpCoverOnPressOrRestingFocus(album)}
				onclick={(event) => openFrontRecordOrFlipTo(event, index)}
			>
				{#if address.albumId !== album.id}
					<div
						in:returnSleeveToCrate={{
							key: album.id,
							duration: moveTime(SLEEVE_FLIGHT_TIME)
						}}
						out:takeSleeveOutOfCrate={{ key: album.id, duration: moveTime(SLEEVE_FLIGHT_TIME) }}
					>
						<Sleeve
							{album}
							sizes={opacity === 0 ? SMALLEST_COVER_IS_ENOUGH : '(max-width: 640px) 72vw, 430px'}
							loadsFirst={index === front}
						>
							<NoteTag {album} />
						</Sleeve>
					</div>
				{/if}
			</a>
		{/each}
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

				<small>{section.count} {section.count === 1 ? 'album' : 'albums'}</small>
			</button>
		{/each}
	</nav>
</section>

<style>
	section {
		--record: min(46dvh, 72vw, 430px);
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
	}

	.way-out {
		position: absolute;
		top: 1rem;
		right: calc(50% + var(--record) / 2 + 1.5rem);
		z-index: 1;
	}

	button {
		color: var(--color-ice);
		font: inherit;
		cursor: pointer;
	}

	.stage {
		position: relative;
		display: grid;
		flex: 1;
		align-items: end;
		justify-items: center;
		min-height: 0;
		perspective: 1100px;
		perspective-origin: 50% 12%;
		clip-path: inset(-200px -100vw 0);
		animation: show-crate-arriving-from-below 0.7s;
		cursor: grab;
		touch-action: none;
		user-select: none;
	}

	@keyframes show-crate-arriving-from-below {
		from,
		to {
			clip-path: inset(-200px -100vw -100vh);
		}
	}

	.stage:active {
		cursor: grabbing;
	}

	.crate {
		--crate-front-ratio: 0.2;
		--crate-depth-ratio: 0.43;
		position: absolute;
		bottom: 0;
		width: calc(var(--record) * 1.28);
		justify-self: center;
	}

	.record {
		grid-area: 1 / 1;
		width: var(--record);
		margin-bottom: calc(var(--record) * 0.09);
		cursor: inherit;
		transform-origin: 50% 100%;
		will-change: transform;
	}

	.record::after {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--color-space-950);
		opacity: var(--shade);
		pointer-events: none;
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
		width: 3.2rem;
		height: 2.8rem;
		border: 1px solid var(--plate-edge);
		border-radius: 4px;
		background: var(--plate-metal);
		box-shadow: var(--plate-up-shadow);
		color: var(--engraving);
	}

	.caption button:hover {
		filter: brightness(1.08);
	}

	.caption button:active {
		box-shadow: var(--plate-down-shadow);
	}

	section::after {
		content: '';
		flex: none;
		height: 0.9rem;
		background:
			linear-gradient(rgb(255 214 160 / 0.3), transparent 2px 45%, rgb(0 0 0 / 0.5)), var(--walnut);
		box-shadow: 0 -3px 10px rgb(0 0 0 / 0.6);
	}

	nav {
		--fade: 2.5rem;
		position: relative;
		display: flex;
		align-items: end;
		padding: 0.5rem var(--fade) 0;
		overflow: auto hidden;
		mask: linear-gradient(
			90deg,
			transparent,
			#000 var(--fade) calc(100% - var(--fade)),
			transparent
		);
		scrollbar-width: none;
	}

	nav button {
		--sunk: 0.4rem;
		position: relative;
		isolation: isolate;
		display: grid;
		flex: none;
		justify-items: center;
		padding: 0.6rem 1.1rem 0.7rem;
		border: 0;
		background: none;
		color: #d6cbb5;
		font: 600 1.15rem/1.2 var(--font-note);
		transform: translateY(var(--sunk));
		transition: transform 0.25s;
	}

	nav small {
		font: 500 0.72rem/1.2 var(--font-sans);
	}

	nav button:nth-child(3n + 2) {
		--sunk: 0.55rem;
	}

	nav button:nth-child(3n) {
		--sunk: 0.3rem;
	}

	nav button::before {
		content: '';
		position: absolute;
		inset: 0 1px;
		z-index: -1;
		border-radius: 6px 6px 0 0;
		background: linear-gradient(#4b4436, #2b271f);
		box-shadow: inset 0 1px 0 rgb(255 240 210 / 0.25);
		transform: perspective(3rem) rotateX(12deg);
		transform-origin: bottom;
	}

	nav button:hover {
		--sunk: 0.15rem;
	}

	nav button:focus-visible {
		outline-offset: -5px;
	}

	nav button:first-child {
		margin-left: auto;
	}

	nav button:last-child {
		margin-right: auto;
	}

	nav button[aria-current] {
		--sunk: 0rem;
		color: var(--engraving);
	}

	nav button[aria-current]::before {
		background: linear-gradient(#ddd2b8, #b3a686);
	}

	@media (max-height: 600px) {
		section {
			--record: min(11rem, 72vw);
		}
	}

	@media (max-width: 640px) {
		.way-out {
			top: 0.6rem;
			right: auto;
			left: 1rem;
		}
	}

	@media (max-width: 640px) and (min-height: 601px) {
		section {
			--record: min(38dvh, 72vw);
		}
	}
</style>
