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
	import Breadcrumb from '$lib/components/music/Breadcrumb.svelte';
	import CrateGrid from '$lib/components/music/CrateGrid.svelte';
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
	afterNavigate(({ from }) => {
		const before = from?.route.id === '/sweet-tunes' ? parseAddress(from.url.searchParams) : null;
		wasOpenedHere = before !== null && !before.albumId;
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
	const openCrate = $derived(findOpenCrate(crates, address));
	const openAlbum = $derived(albums.find((album) => album.id === address.albumId));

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

	function putBack() {
		if (isPuttingBack) return;
		isPuttingBack = true;
		if (wasOpenedHere) history.back();
		else void goto(resolve(toPath({ ...address, albumId: null })), { replaceState: true });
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
		<div class="faceplate">
			<div class="title" data-has-open-crate={openCrate !== null}>
				<Breadcrumb {address} {openCrate} />

				<h1>Sweet Tunes</h1>

				<p>{summary}</p>
			</div>

			<Toolbar {address} hasOpenCrate={openCrate !== null} />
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

	:global(:root:has(.sweet-tunes)) {
		--font-note: 'Caveat Variable', cursive;
		--crate-board: linear-gradient(#1b2c63, #0c1738);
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
		--button-down-shadow: inset 0 2px 4px rgb(0 0 0 / 0.65), 0 0 0 1px #4f493d;
		--dial-light: radial-gradient(
			closest-side,
			#f2fbff,
			var(--color-cyan) 40%,
			var(--color-cobalt) 88%,
			transparent
		);
		--dial-lamp: color-mix(in srgb, var(--color-azure) 42%, transparent);
		--dial-glass:
			linear-gradient(168deg, rgb(255 255 255 / 0.1), transparent 38%),
			radial-gradient(30% 95% at 22% 62%, var(--dial-lamp), transparent),
			radial-gradient(30% 95% at 50% 62%, var(--dial-lamp), transparent),
			radial-gradient(30% 95% at 78% 62%, var(--dial-lamp), transparent),
			linear-gradient(#050a1f, #0c2170 60%, #071443);
		--dial-glass-edge: #0b0a08;
		--dial-glass-shadow:
			inset 0 2px 8px #000, inset 0 0 26px #000, 0 1px 0 rgb(255 255 255 / 0.7),
			0 0 14px color-mix(in srgb, var(--color-cobalt) 45%, transparent);
		--dial-text: color-mix(in srgb, var(--color-cyan), var(--color-ice));
		--dial-text-glow:
			0 0 2px var(--color-ice), 0 0 8px var(--color-cyan), 0 0 18px var(--color-azure);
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
		background:
			linear-gradient(rgb(255 214 160 / 0.22), transparent 0.6rem),
			linear-gradient(transparent calc(100% - 0.8rem), rgb(0 0 0 / 0.4)),
			url('$lib/music/walnut.svg') #4a2d1a;
		box-shadow: 0 10px 28px rgb(0 0 0 / 0.6);
	}

	.faceplate {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.55rem;
		padding: 0.5rem 1rem 0.7rem;
		border-radius: 2px;
		background:
			url('$lib/music/brushed-metal.svg'),
			linear-gradient(100deg, #bcb6a9, #e4e0d5 30%, #cbc6ba 55%, #e0dbd0 78%, #b7b1a4);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.8),
			inset 0 -1px 0 rgb(0 0 0 / 0.35),
			0 0 0 3px #15100b,
			0 0 0 4px rgb(255 214 160 / 0.25);
		color: var(--engraving);
	}

	.faceplate :global(:focus-visible) {
		outline-color: #12308f;
	}

	.title {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		gap: 0 1rem;
		align-items: center;
		font: 400 1.35rem/1.4 var(--font-script);
	}

	h1 {
		margin: 0;
		font: 400 1.45rem/1.3 var(--font-logo);
		text-shadow: 0 1px 0 rgb(255 255 255 / 0.6);
	}

	.title p {
		margin: 0;
		text-align: right;
		white-space: nowrap;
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

		.title[data-has-open-crate='true'] {
			grid-template-columns: minmax(0, 1fr);
		}

		.title[data-has-open-crate='true'] h1 {
			grid-area: auto;
			order: -1;
		}

		.title[data-has-open-crate='true'] p {
			display: none;
		}
	}
</style>
