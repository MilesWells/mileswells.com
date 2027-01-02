<script lang="ts">
	import { fade } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { SMALLEST_COVER_IS_ENOUGH } from '$lib/music/albums';
	import { LAYERS_BETWEEN_NEIGHBORS } from '$lib/music/arrangement';
	import { toPath, type Address, type Crate } from '$lib/music/browse';
	import type { Album } from '$lib/music/collection';
	import { moveTime } from '$lib/music/motion.svelte';
	import CrateFront from './CrateFront.svelte';
	import CrateWalls from './CrateWalls.svelte';
	import FeaturedClip from './FeaturedClip.svelte';
	import NoteTab from './NoteTab.svelte';
	import Sleeve from './Sleeve.svelte';

	let { crates, address, isArrival }: { crates: Crate[]; address: Address; isArrival: boolean } =
		$props();

	const RECORDS_IN_CLEAR_VIEW = 4;
	const RECORDS_NOT_FULLY_COVERED = 14;
	const CRATES_IN_FIRST_DESKTOP_ROW = 5;
	const PACKING = 3.5;

	const toHowFarBack = (depth: number) => 1 - Math.exp(-depth / PACKING);

	const hasNote = ({ copy }: Album) => Boolean(copy.note);

	const isFullyCovered = (album: Album, depth: number) =>
		depth >= RECORDS_NOT_FULLY_COVERED && !hasNote(album);
</script>

<div class="shelves" data-arrival={isArrival} out:fade|global={{ duration: moveTime(300) }}>
	<ul role="list" aria-label="Crates">
		{#each crates as crate, i (crate.id)}
			<li style:--i={i}>
				<a
					data-crate={crate.id}
					data-moves-as-one
					href={resolve(toPath({ ...address, crateId: crate.id }))}
				>
					<CrateWalls {crate} />

					<span class="covers" aria-hidden="true">
						{#each crate.albums as album, depth (album.id)}
							<span
								class="cover"
								data-piece="album {album.id}"
								style:--how-far-back={toHowFarBack(depth).toFixed(4)}
								style:z-index={-depth * LAYERS_BETWEEN_NEIGHBORS}
								style:visibility={isFullyCovered(album, depth) ? 'hidden' : undefined}
							>
								<Sleeve
									{album}
									sizes={depth < RECORDS_IN_CLEAR_VIEW
										? '(max-width: 640px) 60vw, 200px'
										: SMALLEST_COVER_IS_ENOUGH}
									loadsFirst={depth === 0 && i < CRATES_IN_FIRST_DESKTOP_ROW}
								>
									{#if hasNote(album)}
										<NoteTab />
									{/if}

									{#if album.id === crate.featuredAlbumId}
										<FeaturedClip />
									{/if}
								</Sleeve>
							</span>
						{/each}
					</span>

					<CrateFront {crate} />
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	.shelves {
		position: absolute;
		inset: 0;
		overflow: hidden auto;
		container-type: inline-size;
	}

	ul {
		--crate-front-ratio: 0.41;
		--crate-depth-ratio: 0.37;
		--covers-ratio: 0.6;
		--room-for-stack: 3.6rem;
		--columns: 2;
		--gap: 1.5rem;
		--shelf: 1rem;
		--top: 1rem;
		--crate: calc((100cqw - (var(--columns) + 1) * var(--gap)) / var(--columns));
		--row: calc(
			var(--room-for-stack) + var(--crate) * (var(--covers-ratio) + var(--crate-front-ratio))
		);
		--row-gap: calc(var(--shelf) + 1.5rem);
		--pitch: calc(var(--row) + var(--row-gap));
		position: relative;
		isolation: isolate;
		display: flex;
		flex-wrap: wrap;
		gap: var(--row-gap) var(--gap);
		justify-content: center;
		margin: 0;
		padding: var(--top) var(--gap) calc(var(--shelf) + 1.5rem);
		list-style: none;
	}

	ul::before {
		content: '';
		position: absolute;
		inset: var(--top) 0 0;
		z-index: -1;
		background:
			linear-gradient(
					transparent var(--row),
					rgb(255 214 160 / 0.4) var(--row) calc(var(--row) + 2px),
					rgb(0 0 0 / 0.5) calc(var(--row) + 2px),
					transparent calc(var(--row) + var(--shelf) * 0.45),
					rgb(0 0 0 / 0.55) calc(var(--row) + var(--shelf))
				)
				0 0 / 100% var(--pitch),
			var(--walnut);
		mask: linear-gradient(
				transparent var(--row),
				#000 var(--row) calc(var(--row) + var(--shelf)),
				rgb(0 0 0 / 0.55) calc(var(--row) + var(--shelf)),
				transparent calc(var(--row) + var(--shelf) + 0.8rem)
			)
			0 0 / 100% var(--pitch);
		transition: opacity 0.4s;
	}

	:global(body:has(> [data-record-jump])) ul::before {
		opacity: 0;
	}

	@container (min-width: 48rem) {
		ul {
			--columns: 3;
		}
	}

	@container (min-width: 63.5rem) {
		ul {
			--columns: 4;
		}
	}

	@container (min-width: 79rem) {
		ul {
			--columns: 5;
		}
	}

	@container (min-width: 94.5rem) {
		ul {
			--columns: 6;
		}
	}

	@container (min-width: 110rem) {
		ul {
			--columns: 7;
		}
	}

	a {
		position: relative;
		display: block;
		padding: var(--room-for-stack) 0 calc(var(--crate-front-ratio) * 100%);
		color: var(--color-ice);
		text-decoration: none;
	}

	li {
		position: relative;
		flex: none;
		width: var(--crate);
	}

	.covers {
		position: relative;
		display: grid;
		align-items: end;
		justify-items: center;
		aspect-ratio: 1 / var(--covers-ratio);
		min-height: 0;
	}

	.covers::before {
		content: '';
		aspect-ratio: 1;
	}

	.covers::before,
	.cover {
		grid-area: 1 / 1;
		width: 78%;
	}

	.cover {
		--rise: 3.4rem;
		--shrink: 22%;
		--sleeve-shadow: 0 0 transparent;
		transform: translateY(calc(var(--how-far-back) * (-1 * var(--rise) - var(--shrink))))
			scale(calc(1 - var(--how-far-back) * 0.22));
		transform-origin: bottom;
		transition: translate 0.25s;
	}

	.cover::after {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--color-space-950);
		opacity: calc(var(--how-far-back) * 0.6);
	}

	a:hover .cover,
	a:focus-visible .cover {
		translate: 0 -0.7rem;
	}

	:global(body:has(> [data-record-jump])) li :global(*) {
		border-radius: 0;
		box-shadow: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		:global(:not([data-motion='reduced'])) > :global(main) > [data-arrival='true'] li {
			animation: drop 0.7s cubic-bezier(0.3, 1.4, 0.5, 1) calc(var(--i) * 50ms) backwards;
		}
	}

	:global([data-motion='full']) [data-arrival='true'] li {
		animation: drop 0.7s cubic-bezier(0.3, 1.4, 0.5, 1) calc(var(--i) * 50ms) backwards;
	}

	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-40vh);
		}
	}

	@media (max-width: 640px) {
		.shelves {
			overflow: auto hidden;
			scroll-snap-type: x mandatory;
		}

		ul {
			--crate: 67.24cqw;
			flex-wrap: nowrap;
			align-items: center;
			justify-content: start;
			width: max-content;
			min-height: 100%;
			padding: 1rem 10.2cqw 2rem;
		}

		ul::before {
			display: none;
		}

		li {
			scroll-snap-align: center;
		}

		.covers {
			aspect-ratio: auto;
			height: min(44vw, 34dvh);
		}

		.covers::before,
		.cover {
			width: min(78%, 46dvh);
		}
	}
</style>
