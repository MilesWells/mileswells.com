<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import CrateGrid from '$lib/components/music/CrateGrid.svelte';
	import MotionSwitch from '$lib/components/music/MotionSwitch.svelte';
	import OpenRecord from '$lib/components/music/OpenRecord.svelte';
	import RecordBin from '$lib/components/music/RecordBin.svelte';
	import Shelf from '$lib/components/music/Shelf.svelte';
	import Toolbar from '$lib/components/music/Toolbar.svelte';
	import WarpStars from '$lib/components/music/WarpStars.svelte';
	import { albums } from '$lib/music/albums';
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

	let wasOpenedHere = false;
	let isPuttingBack = false;
	let main: HTMLElement;
	afterNavigate(({ type, from }) => {
		if (type !== 'enter') isArrival = false;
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
		--key-edge: #02040c;
		--key-up: linear-gradient(#2c4188, #16244f);
		--key-up-shadow:
			inset 0 1px 0 rgb(207 232 255 / 0.32), inset 0 -2px 0 rgb(4 8 22 / 0.45),
			0 2px 4px rgb(0 0 0 / 0.5);
		--key-down: linear-gradient(#070d22, #101b40);
		--key-down-shadow: inset 0 3px 7px rgb(0 0 0 / 0.75), inset 0 -1px 0 rgb(207 232 255 / 0.12);
		--amber-key: linear-gradient(#ffd0a0, var(--color-amber) 45%, #e88f3f);
		--amber-key-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.6), inset 0 -2px 0 rgb(120 55 0 / 0.35),
			0 2px 4px rgb(0 0 0 / 0.5);
		--well: #050a1c;
		--well-shadow: inset 0 2px 6px rgb(0 0 0 / 0.9), 0 1px 0 rgb(207 232 255 / 0.16);
		--lamp-off: #3a2a22;
		--lamp-glow: 0 0 8px color-mix(in srgb, var(--color-amber) 80%, transparent);
	}

	:global(body:has(.sweet-tunes) .stars) {
		display: none;
	}

	.sweet-tunes {
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}

	.sweet-tunes[data-motion='reduced'] :global(*),
	.sweet-tunes[data-motion='reduced'] :global(*::before),
	.sweet-tunes[data-motion='reduced'] :global(*::after) {
		transition: none;
	}

	header {
		position: relative;
		z-index: 5;
		display: flex;
		flex-wrap: wrap;
		gap: 0.8rem;
		padding: 0.9rem 1.5rem 1rem;
		border-bottom: 1px solid var(--key-edge);
		background:
			repeating-linear-gradient(90deg, rgb(207 232 255 / 0.025) 0 1px, transparent 1px 3px),
			linear-gradient(#1a2857, #0d1737 70%, #0a1230);
		box-shadow:
			inset 0 1px 0 rgb(207 232 255 / 0.25),
			inset 0 -1px 0 rgb(207 232 255 / 0.14),
			0 10px 28px rgb(0 0 0 / 0.5);
	}

	.title {
		display: grid;
		grid-template-columns: auto 1fr auto;
		gap: 0 1.2rem;
		align-items: center;
		width: 100%;
	}

	.title::after {
		content: '';
		grid-area: 2 / 2;
		height: 1.25rem;
		background: linear-gradient(
			var(--color-amber) 0 20%,
			transparent 0 27%,
			#d9743a 0 47%,
			transparent 0 54%,
			var(--color-azure) 0 74%,
			transparent 0 81%,
			var(--color-cobalt) 0
		);
	}

	h1 {
		margin: 0;
		background: linear-gradient(90deg, #fff, var(--color-ice), var(--color-amber));
		background-clip: text;
		color: transparent;
		filter: drop-shadow(0 2px 0 var(--color-cobalt)) drop-shadow(0 3px 2px rgb(0 0 0 / 0.6));
		font: 700 2.2rem/1.2 var(--font-display);
	}

	.title p {
		grid-area: 2 / 3;
		margin: 0;
		padding: 0.35rem 0.8rem;
		border: 1px solid var(--key-edge);
		border-radius: 5px;
		background: var(--well);
		box-shadow: var(--well-shadow);
		color: var(--color-amber);
		font-size: 0.85rem;
		font-variant-numeric: tabular-nums;
		text-shadow: 0 0 10px color-mix(in srgb, var(--color-amber) 55%, transparent);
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
		flex: 1;
		min-height: 0;
	}

	.empty {
		margin: 0;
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

		.title {
			column-gap: 0.7rem;
		}

		.title p {
			padding-inline: 0.55rem;
			font-size: 0.75rem;
		}

		h1 {
			font-size: 1.6rem;
		}
	}
</style>
