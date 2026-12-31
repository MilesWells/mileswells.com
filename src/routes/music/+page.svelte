<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import CrateGrid from '$lib/components/music/CrateGrid.svelte';
	import Shelf from '$lib/components/music/Shelf.svelte';
	import Toolbar from '$lib/components/music/Toolbar.svelte';
	import { albums } from '$lib/music/albums';
	import { findCrates, findOpenCrate, parseAddress, START, toPath } from '$lib/music/browse';

	const artistCount = new Set(albums.map(({ artist }) => artist).filter((a) => a !== 'Various'))
		.size;
	const summary = `${albums.length} albums, ${artistCount} artists`;

	const PRERENDERED_ADDRESS = START;
	let isHydrated = $state(false);
	onMount(() => (isHydrated = true));

	const address = $derived(isHydrated ? parseAddress(page.url.searchParams) : PRERENDERED_ADDRESS);
	const crates = $derived(findCrates(albums, address));
	const openCrate = $derived(findOpenCrate(crates, address));
</script>

<svelte:head>
	<title>Sweet Tunes — Miles Wells</title>

	<meta name="description" content="The record collection of Miles Wells: {summary}." />

	<meta name="theme-color" content="#040816" />
</svelte:head>

<div class="sweet-tunes" data-sveltekit-keepfocus data-sveltekit-noscroll>
	<header>
		<div class="title">
			<a class="home" href={resolve('/')}>← Miles Wells</a>

			<h1>Sweet Tunes</h1>

			<p>{summary}</p>
		</div>

		<Toolbar {address} {crates} />
	</header>

	<main>
		{#if crates.length === 0 || (address.crateId && !openCrate)}
			<p class="empty">
				No records match. <a href={resolve(toPath(START))}>Show the whole collection</a>
			</p>
		{:else if openCrate}
			<CrateGrid crate={openCrate} />
		{:else}
			<Shelf {crates} {address} />
		{/if}
	</main>
</div>

<style>
	:global(:root:has(.sweet-tunes)) {
		--crate-board: linear-gradient(#1b2c63, #0c1738);
	}

	.sweet-tunes {
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}

	header {
		position: relative;
		z-index: 5;
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		align-items: end;
		justify-content: space-between;
		padding: 1.25rem 1.5rem;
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
			display: grid;
			grid-template-columns: 1fr auto;
			align-items: baseline;
			width: 100%;
		}

		.home {
			grid-column: 1 / -1;
		}

		h1 {
			font-size: 1.6rem;
		}
	}
</style>
