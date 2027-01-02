<script lang="ts" module>
	import { jump } from '$lib/music/record-jump';
	import { animatePageChangesWith } from '$lib/page-change';

	animatePageChangesWith(jump);
</script>

<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import CrateGrid from '$lib/components/music/CrateGrid.svelte';
	import OpenRecord from '$lib/components/music/OpenRecord.svelte';
	import RecordBin from '$lib/components/music/RecordBin.svelte';
	import Shelf from '$lib/components/music/Shelf.svelte';
	import Toolbar from '$lib/components/music/Toolbar.svelte';
	import WarpStars from '$lib/components/music/WarpStars.svelte';
	import { albums } from '$lib/music/albums';
	import type { Album } from '$lib/music/collection';
	import { moveFrom, readArrangement, type Arrangement } from '$lib/music/arrangement';
	import {
		countShown,
		findCrates,
		findOpenCrate,
		parseAddress,
		START,
		toPath,
		type Address
	} from '$lib/music/browse';
	import { motion } from '$lib/music/motion.svelte';
	import { loadTracklists } from '$lib/music/tracklists';

	const wholeCollection = countShown(findCrates(albums, START));

	const PRERENDERED_ADDRESS = START;
	let isHydrated = $state(false);
	onMount(() => (isHydrated = true));

	let isArrival = $state(true);
	$effect(function endArrivalSoTheMotionSwitchCannotPlayIt() {
		if (motion.isReduced) isArrival = false;
	});
	beforeNavigate(() => {
		isArrival = false;
	});

	let wasOpenedHere = false;
	let isPuttingBack = false;
	let main: HTMLElement;
	afterNavigate(({ from, to }) => {
		const before = from?.route.id === '/sweet-tunes' ? parseAddress(from.url.searchParams) : null;
		const isBrowsing = before?.albumId && to?.url.searchParams.has('record');
		if (!isBrowsing) wasOpenedHere = before !== null && !before.albumId;
		isPuttingBack = false;
		if (before) void moveLostFocusToNewView(before);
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
		const firstReachableLink = newView?.querySelector<HTMLElement>(
			'a:not([tabindex="-1"], [data-leaves-crate])'
		);
		(crateLeft ?? firstReachableLink)?.focus();
	}

	const motionLevel = $derived(motion.isReduced ? 'reduced' : 'full');

	const address = $derived(isHydrated ? parseAddress(page.url.searchParams) : PRERENDERED_ADDRESS);
	const crates = $derived(findCrates(albums, address));
	const counts = $derived(countShown(crates));
	const openCrate = $derived(findOpenCrate(crates, address));
	const openAlbum = $derived(albums.find((album) => album.id === address.albumId));
	const openRecords = $derived(openAlbum ? [{ dialogId: 'open record', album: openAlbum }] : []);

	$effect(() => {
		if (openCrate) void loadTracklists();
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

	const browseTo = ({ id }: Album) =>
		goto(resolve(toPath({ ...address, albumId: id })), {
			replaceState: true,
			keepFocus: true,
			noScroll: true
		});

	function putBack() {
		if (isPuttingBack) return;
		isPuttingBack = true;
		if (wasOpenedHere) history.back();
		else void goto(resolve(toPath({ ...address, albumId: null })), { replaceState: true });
	}
</script>

<svelte:head>
	<title>Sweet Tunes — Miles Wells</title>

	<meta
		name="description"
		content="The record collection of Miles Wells: {wholeCollection.albums} albums, {wholeCollection.artists} artists."
	/>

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
		<div class="faceplate">
			<div class="title">
				<a href={resolve('/')}>Miles Wells</a>

				<h1>Sweet Tunes</h1>

				<p>
					{counts.albums}
					{counts.albums === 1 ? 'album' : 'albums'}, {counts.artists}
					{counts.artists === 1 ? 'artist' : 'artists'}
				</p>
			</div>

			<Toolbar {address} {counts} hasOpenCrate={openCrate !== null} />
		</div>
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

{#each openRecords as { dialogId, album } (dialogId)}
	<OpenRecord {album} shownAlbums={openCrate?.albums ?? []} onbrowse={browseTo} onclose={putBack} />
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

	@font-face {
		font-family: 'Diplomata';
		font-style: normal;
		font-display: swap;
		font-weight: 400;
		src: url('@fontsource/diplomata/files/diplomata-latin-400-normal.woff2') format('woff2');
	}

	@font-face {
		font-family: 'Playball';
		font-style: normal;
		font-display: swap;
		font-weight: 400;
		src: url('@fontsource/playball/files/playball-latin-400-normal.woff2') format('woff2');
	}

	@font-face {
		font-family: 'Six Caps';
		font-style: normal;
		font-display: swap;
		font-weight: 400;
		src: url('@fontsource/six-caps/files/six-caps-latin-400-normal.woff2') format('woff2');
	}

	@font-face {
		font-family: 'Michroma';
		font-style: normal;
		font-display: swap;
		font-weight: 400;
		src: url('@fontsource/michroma/files/michroma-latin-400-normal.woff2') format('woff2');
	}

	@property --crate-front-ratio {
		syntax: '<number>';
		inherits: true;
		initial-value: 0.41;
	}

	@property --crate-depth-ratio {
		syntax: '<number>';
		inherits: true;
		initial-value: 0.37;
	}

	:global(:root:has(.sweet-tunes, [data-record-jump])) {
		--font-note: 'Caveat Variable', cursive;
		--walnut: url('$lib/music/walnut.svg') #824725;
		--crate-dark: #0a0705;
		--label-card: #efe5c8;
		--brass: linear-gradient(160deg, #f6df9a, #a87a2c 35%, #f0d489 55%, #8a6020);
		--font-logo: 'Diplomata', var(--font-display);
		--font-script: 'Playball', cursive;
		--font-dial-numbers: 'Six Caps', var(--font-display);
		--font-dial-text: 'Michroma', var(--font-display);
		--engraving: #1d1912;
		--spun-metal: conic-gradient(
			from 25deg,
			#f7f4ec,
			#a8a296 12%,
			#e9e5da 25%,
			#99938a 38%,
			#f7f4ec 50%,
			#a8a296 62%,
			#e9e5da 75%,
			#99938a 88%,
			#f7f4ec
		);
		--button-up-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.55), 0 0 0 1px #4f493d, 0 3px 4px 1px rgb(0 0 0 / 0.55);
		--plate-metal: url('$lib/music/brushed-metal.svg'), linear-gradient(#ece8de, #b9b3a6);
		--walnut-case:
			linear-gradient(rgb(255 214 160 / 0.22), transparent 0.6rem),
			linear-gradient(transparent calc(100% - 0.8rem), rgb(0 0 0 / 0.4)), var(--walnut);
		--faceplate-metal:
			url('$lib/music/brushed-metal.svg'),
			linear-gradient(100deg, #bcb6a9, #e4e0d5 30%, #cbc6ba 55%, #e0dbd0 78%, #b7b1a4);
		--faceplate-edge:
			inset 0 1px 0 rgb(255 255 255 / 0.8), inset 0 -1px 0 rgb(0 0 0 / 0.35), 0 0 0 3px #15100b,
			0 0 0 4px rgb(255 214 160 / 0.25);
		--focus-on-metal: #12308f;
		--plate-edge: #4f493d;
		--plate-up-shadow: inset 0 1px 0 #fff, 0 3px 6px rgb(0 0 0 / 0.6);
		--plate-down-shadow: inset 0 3px 6px rgb(0 0 0 / 0.5);
		--backlight-bright: #2b7df0;
		--backlight-dimmest-for-text: #2472e6;
		--backlight-dim: #0d63db;
		--backlight-between-lamps: #1c3fa5;
		--dial-glass: #020204;
		--dial-glass-edge: #0b0a08;
		--cutout: #fff;
		--needle: #ff5b45;
		--lamp-off: radial-gradient(circle at 35% 30%, #7a4a3c, #2a120c 70%);
		--lamp-on: radial-gradient(circle at 40% 35%, #fff1d0, #ff8a3c 45%, #e8401c);
		--lamp-rim: 0 0 0 1.5px #3a342a, 0 0 0 2.5px rgb(255 255 255 / 0.5);
		--lamp-glow: 0 0 8px 3px rgb(255 96 32 / 0.65);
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

	.sweet-tunes[data-motion='reduced'] :global(*),
	.sweet-tunes[data-motion='reduced'] :global(*::before),
	.sweet-tunes[data-motion='reduced'] :global(*::after) {
		transition: none;
	}

	header {
		position: relative;
		z-index: 5;
		padding: 0.8rem 1.4rem 0.95rem;
		background: var(--walnut-case);
		box-shadow: 0 10px 28px rgb(0 0 0 / 0.6);
	}

	.faceplate {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.55rem;
		padding: 0.5rem 1rem 0.7rem;
		border-radius: 2px;
		background: var(--faceplate-metal);
		box-shadow: var(--faceplate-edge);
		color: var(--engraving);
	}

	.faceplate :global(:focus-visible) {
		outline-color: var(--focus-on-metal);
	}

	.title {
		position: absolute;
		bottom: 0.45rem;
		left: 50%;
		display: grid;
		justify-items: center;
		translate: -50%;
		font: 400 1.35rem/1.4 var(--font-script);
		white-space: nowrap;
	}

	.title a {
		color: inherit;
		text-decoration: none;
	}

	.title a:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
	}

	h1 {
		order: -1;
		margin: 0;
		font: 400 clamp(1.6rem, 2.1vw, 1.9rem) / 1.2 var(--font-logo);
		text-shadow: 0 1px 0 rgb(255 255 255 / 0.6);
	}

	.title p {
		display: none;
		margin: 0;
		text-align: right;
	}

	a {
		color: var(--color-azure);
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

	@media (max-width: 1240px) {
		.title {
			position: static;
			grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
			gap: 0 1rem;
			align-items: center;
			justify-items: stretch;
			translate: none;
		}

		h1 {
			order: 0;
			font-size: 1.45rem;
		}

		.title p {
			display: block;
		}
	}

	@media (max-width: 900px) {
		h1 {
			font-size: 1.2rem;
		}

		.title {
			font-size: 1.15rem;
		}
	}

	@media (max-width: 640px) {
		header {
			padding: 0.5rem 0.5rem 0.6rem;
		}

		.faceplate {
			padding: 0.4rem 0.6rem 0.6rem;
		}

		.title {
			grid-template-columns: auto auto;
			justify-content: space-between;
			font-size: 1.15rem;
		}

		h1 {
			grid-area: 1 / 1 / 2 / 3;
			justify-self: center;
		}
	}
</style>
