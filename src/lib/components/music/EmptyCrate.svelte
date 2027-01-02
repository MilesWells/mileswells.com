<script lang="ts">
	import { fade } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { START, toPath, type Crate } from '$lib/music/browse';
	import { moveTime } from '$lib/music/motion.svelte';
	import CrateFront from './CrateFront.svelte';
	import CrateWalls from './CrateWalls.svelte';

	const crate: Crate = {
		id: 'without-records',
		name: 'No records match',
		albums: [],
		tabs: [],
		featuredAlbumId: null
	};
</script>

<section in:fade|global={{ duration: moveTime(300) }}>
	<div class="crate">
		<CrateWalls {crate} />

		<CrateFront {crate} />
	</div>

	<a href={resolve(toPath(START))}>Show the whole collection</a>
</section>

<style>
	section {
		position: absolute;
		inset: 0;
		display: grid;
		gap: 1.6rem;
		align-content: center;
		justify-items: center;
	}

	.crate {
		--crate-front-ratio: 0.41;
		--crate-depth-ratio: 0.37;
		position: relative;
		width: min(26rem, 76vw);
		aspect-ratio: 1 / calc(var(--crate-front-ratio) + var(--crate-depth-ratio));
	}

	a {
		padding: 0.6rem 1.1rem;
		border: 1px solid var(--plate-edge);
		border-radius: 4px;
		background: var(--plate-metal);
		box-shadow: var(--plate-up-shadow);
		color: var(--engraving);
		font-weight: 650;
		text-decoration: none;
	}

	a:hover {
		filter: brightness(1.08);
	}

	a:active {
		box-shadow: var(--plate-down-shadow);
	}
</style>
