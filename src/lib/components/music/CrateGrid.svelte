<script lang="ts">
	import { cubicInOut } from 'svelte/easing';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import type { Crate } from '$lib/music/browse';
	import { receiveSleeve, sendSleeve } from '$lib/music/flight';
	import { moveTime } from '$lib/music/motion.svelte';
	import Sleeve from './Sleeve.svelte';

	let { crate }: { crate: Crate } = $props();
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<section aria-label={crate.name} tabindex="0" out:fade|global={{ duration: moveTime(300) }}>
	<ul role="list">
		{#each crate.albums as album, appearanceOrder (album.id)}
			<li animate:flip={{ duration: moveTime(650), easing: cubicInOut }}>
				<div
					in:receiveSleeve|global={{ key: album.id, appearanceOrder }}
					out:sendSleeve|global={{ key: album.id }}
				>
					<Sleeve {album} sizes="(max-width: 640px) 30vw, 180px" />
				</div>

				<b>{album.title}</b>

				<small>{[album.artist, album.originalYear].filter(Boolean).join(' · ')}</small>
			</li>
		{/each}
	</ul>
</section>

<style>
	section {
		position: absolute;
		inset: 0;
		overflow-y: auto;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: 1.6rem 1.2rem;
		margin: 0;
		padding: 2rem 1.5rem 3rem;
		list-style: none;
	}

	li {
		display: grid;
		align-content: start;
		gap: 0.15rem;
		min-width: 0;
		font-size: 0.88rem;
	}

	b {
		margin-top: 0.4rem;
		font-weight: 600;
	}

	b,
	small {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@media (max-width: 640px) {
		ul {
			grid-template-columns: repeat(auto-fill, minmax(6.6rem, 1fr));
			gap: 1rem 0.8rem;
			padding: 1.5rem 1rem;
		}
	}
</style>
