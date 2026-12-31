<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import CrateGrid from '$lib/components/music/CrateGrid.svelte';
	import MotionSwitch from '$lib/components/music/MotionSwitch.svelte';
	import OpenRecord from '$lib/components/music/OpenRecord.svelte';
	import RecordBin from '$lib/components/music/RecordBin.svelte';
	import Shelf from '$lib/components/music/Shelf.svelte';
	import Toolbar from '$lib/components/music/Toolbar.svelte';
	import WarpStars from '$lib/components/music/WarpStars.svelte';
	import { albums } from '$lib/music/albums';
	import { moveFrom, readArrangement, type Arrangement } from '$lib/music/arrangement';
	import {
		findCrates,
		findOpenCrate,
		parseAddress,
		START,
		toPath,
		type Address
	} from '$lib/music/browse';
	import { motion } from '$lib/music/motion.svelte';
	import { loadTracklists } from '$lib/music/tracklists';

	const artistCount = new Set(albums.map(({ artist }) => artist).filter((a) => a !== 'Various'))
		.size;
	const summary = `${albums.length} albums, ${artistCount} artists`;

	const PRERENDERED_ADDRESS = START;
	let isHydrated = $state(false);
	onMount(() => (isHydrated = true));

	const ARRIVAL_TIME = 3000;
	let isArrival = $state(true);
	function endArrivalSoTheMotionSwitchCannotReplayIt() {
		const timer = setTimeout(() => (isArrival = false), ARRIVAL_TIME);
		return () => clearTimeout(timer);
	}
	onMount(endArrivalSoTheMotionSwitchCannotReplayIt);
	beforeNavigate(() => {
		isArrival = false;
	});

	let wasOpenedHere = false;
	let isPuttingBack = false;
	let main: HTMLElement;
	afterNavigate(({ from }) => {
		const before = from?.route.id === '/music' ? parseAddress(from.url.searchParams) : null;
		wasOpenedHere = before !== null && !before.albumId;
		isPuttingBack = false;
		if (before) moveLostFocusToNewView(before);
	});

	function isFocusLost() {
		const { activeElement } = document;
		return activeElement === document.body || Boolean(activeElement?.closest('[inert]'));
	}

	async function moveLostFocusToNewView(before: Address) {
		await tick();
		if (!isFocusLost()) return;
		const newView = main.querySelector(':scope > :not([inert])');
		const crateLeft = newView?.querySelector<HTMLElement>(
			`[data-crate="${CSS.escape(before.crateId ?? '')}"]`
		);
		const firstReachableLink = newView?.querySelector<HTMLElement>('a:not([tabindex="-1"])');
		(crateLeft ?? firstReachableLink)?.focus();
	}

	const motionLevel = $derived(motion.isReduced ? 'reduced' : 'full');

	const address = $derived(isHydrated ? parseAddress(page.url.searchParams) : PRERENDERED_ADDRESS);
	const crates = $derived(findCrates(albums, address));
	const openCrate = $derived(findOpenCrate(crates, address));
	const openAlbum = $derived(albums.find((album) => album.id === address.albumId));

	$effect(() => {
		if (openCrate) loadTracklists();
	});

	const shownInOrder = $derived(
		[address.grouping, address.layout, openCrate?.id]
			.concat(
				(openCrate ? [openCrate] : crates).flatMap((crate) => crate.albums.map(({ id }) => id))
			)
			.join()
	);
	let arrangementBefore: Arrangement | undefined;
	$effect.pre(() => {
		void shownInOrder;
		if (main) arrangementBefore = readArrangement(main);
	});
	$effect(() => {
		void shownInOrder;
		untrack(() => arrangementBefore && moveFrom(arrangementBefore, main));
	});

	function putBack() {
		if (isPuttingBack) return;
		isPuttingBack = true;
		if (wasOpenedHere) history.back();
		else goto(resolve(toPath({ ...address, albumId: null })), { replaceState: true });
	}
</script>

<svelte:head>
	<title>Sweet Tunes — Miles Wells</title>

	<meta name="description" content="The record collection of Miles Wells: {summary}." />

	<meta name="theme-color" content="#040816" />
</svelte:head>

<WarpStars streaksOnChangeOf="{address.grouping} {address.format} {address.hasNote}" />

<div
	class="sweet-tunes"
	data-motion={isHydrated ? motionLevel : undefined}
	data-sveltekit-keepfocus
	data-sveltekit-noscroll
>
	<header>
		<div class="title">
			<a class="home" href={resolve('/')}>← Miles Wells</a>

			<MotionSwitch />

			<h1>Sweet Tunes</h1>

			<p>{summary}</p>
		</div>

		<Toolbar {address} {crates} hasOpenCrate={openCrate !== null} />
	</header>

	<main bind:this={main}>
		{#if crates.length === 0 || (address.crateId && !openCrate)}
			<p class="empty">
				No records match. <a href={resolve(toPath(START))}>Show the whole collection</a>
			</p>
		{:else if openCrate && address.layout === 'grid'}
			<CrateGrid crate={openCrate} {address} />
		{:else if openCrate}
			{#key openCrate.id}
				<RecordBin crate={openCrate} {address} />
			{/key}
		{:else}
			<Shelf {crates} {address} {isArrival} />
		{/if}
	</main>
</div>

{#each openAlbum ? [openAlbum] : [] as album (album.id)}
	<OpenRecord {album} onclose={putBack} />
{/each}

<style>
	@font-face {
		font-family: 'Caveat Variable';
		font-style: normal;
		font-display: swap;
		font-weight: 400 700;
		src: url('@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2')
			format('woff2-variations');
	}

	:global(:root:has(.sweet-tunes)) {
		--font-note: 'Caveat Variable', cursive;
		--crate-board: linear-gradient(#1b2c63, #0c1738);
	}

	:global(body:has(.sweet-tunes) .stars) {
		display: none;
	}

	.sweet-tunes {
		display: flex;
		flex-direction: column;
		height: 100dvh;
		overflow: clip;
	}

	.sweet-tunes[data-motion='reduced'] :global(*) {
		transition: none;
	}

	header {
		position: relative;
		z-index: 5;
		display: flex;
		flex-wrap: wrap;
		gap: 0.8rem;
		padding: 1.25rem 1.5rem;
	}

	.title {
		display: grid;
		grid-template-columns: auto 1fr auto;
		gap: 0 1.2rem;
		align-items: baseline;
		width: 100%;
	}

	h1 {
		margin: 0;
		background: linear-gradient(90deg, #fff, var(--color-ice), var(--color-amber));
		background-clip: text;
		color: transparent;
		font: 700 2.2rem/1.2 var(--font-display);
	}

	p {
		margin: 0.2rem 0 0;
		font-size: 0.9rem;
	}

	a {
		color: var(--color-azure);
	}

	.home {
		grid-column: 1 / 3;
		font-size: 0.9rem;
		text-decoration: none;
	}

	.home:hover {
		color: var(--color-cyan);
	}

	main {
		position: relative;
		isolation: isolate;
		flex: 1;
		min-height: 0;
	}

	main :global([data-has-moved-on]) {
		visibility: hidden !important;
	}

	.empty {
		padding: 4rem 1.5rem;
		font-size: 1.1rem;
		text-align: center;
	}

	@media (max-height: 600px) {
		.sweet-tunes {
			height: auto;
			min-height: 100dvh;
		}

		main {
			flex: none;
			height: 25rem;
		}
	}

	@media (max-width: 640px) {
		header {
			gap: 0.7rem;
			padding: 0.8rem 1rem;
		}

		.title p {
			grid-column: 2 / 4;
			text-align: right;
		}

		h1 {
			font-size: 1.6rem;
		}
	}
</style>
