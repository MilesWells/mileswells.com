<script lang="ts">
	import { fade } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { toPath, type Address, type Crate } from '$lib/music/browse';
	import { loadCloseUpCoverOnPressOrRestingFocus } from '$lib/music/covers';
	import { returnSleeveToCrate, takeSleeveOutOfCrate } from '$lib/music/flight';
	import { moveTime } from '$lib/music/motion.svelte';
	import { SLEEVE_FLIGHT_TIME } from '$lib/music/record-times';
	import AllCratesLink from './AllCratesLink.svelte';
	import FeaturedClip from './FeaturedClip.svelte';
	import NoteTag from './NoteTag.svelte';
	import Sleeve from './Sleeve.svelte';

	let { crate, address }: { crate: Crate; address: Address } = $props();

	const keepInViewWhileOpen = (isOpen: boolean) => (record: HTMLElement) => {
		if (isOpen) record.scrollIntoView({ block: 'nearest' });
	};
</script>

<section aria-label={crate.name} out:fade|global={{ duration: moveTime(300) }}>
	<div class="heading">
		<AllCratesLink {address} />

		<h2>{crate.name}</h2>
	</div>

	<ul role="list">
		{#each crate.albums as album (album.id)}
			<li {@attach keepInViewWhileOpen(address.albumId === album.id)}>
				<a
					href={resolve(toPath({ ...address, albumId: album.id }))}
					aria-label="{album.artist}, {album.title}{album.id === crate.featuredAlbumId
						? ', featured'
						: ''}"
					{@attach loadCloseUpCoverOnPressOrRestingFocus(album)}
				>
					<div class="sleeve" data-piece="album {album.id}">
						{#if address.albumId !== album.id}
							<div
								in:returnSleeveToCrate={{
									key: album.id,
									duration: moveTime(SLEEVE_FLIGHT_TIME)
								}}
								out:takeSleeveOutOfCrate={{
									key: album.id,
									duration: moveTime(SLEEVE_FLIGHT_TIME)
								}}
							>
								<Sleeve {album} sizes="(max-width: 640px) 30vw, 180px">
									<NoteTag {album} />

									{#if album.id === crate.featuredAlbumId}
										<FeaturedClip />
									{/if}
								</Sleeve>
							</div>
						{/if}
					</div>
				</a>

				<p data-piece="caption {album.id}">
					<b>{album.title}</b>

					<small>{[album.artist, album.originalYear].filter(Boolean).join(' · ')}</small>
				</p>
			</li>
		{/each}
	</ul>
</section>

<style>
	section {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		overflow-y: auto;
	}

	.heading {
		display: flex;
		gap: 1.2rem;
		align-items: center;
		padding: 1rem 1.5rem 0;
	}

	h2 {
		margin: 0;
		font: 700 1.9rem/1 var(--font-note);
	}

	ul {
		display: grid;
		flex: 1 0 auto;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: 1.6rem 1.2rem;
		align-content: start;
		margin: 0;
		padding: 2rem 1.5rem 3rem;
		overflow: clip;
		list-style: none;
	}

	li {
		position: relative;
		min-width: 0;
	}

	a {
		position: relative;
		display: block;
		aspect-ratio: 1;
		transition: translate 0.25s;
	}

	a:hover {
		translate: 0 -6px;
	}

	.sleeve {
		align-content: end;
		height: 100%;
		transform-origin: bottom;
	}

	p {
		display: grid;
		gap: 0.15rem;
		margin: 0.55rem 0 0;
		font-size: 0.88rem;
		transform-origin: bottom;
	}

	b {
		font-weight: 600;
	}

	b,
	small {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@media (max-width: 640px) {
		.heading {
			padding: 0.6rem 1rem 0;
		}

		ul {
			grid-template-columns: repeat(auto-fill, minmax(6.6rem, 1fr));
			gap: 1rem 0.8rem;
			padding: 1.5rem 1rem;
		}
	}
</style>
