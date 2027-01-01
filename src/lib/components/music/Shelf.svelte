<script lang="ts">
	import { fade } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { SMALLEST_COVER_IS_ENOUGH } from '$lib/music/albums';
	import { LAYERS_BETWEEN_NEIGHBORS } from '$lib/music/arrangement';
	import { toPath, type Address, type Crate } from '$lib/music/browse';
	import type { Album } from '$lib/music/collection';
	import { moveTime } from '$lib/music/motion.svelte';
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

<ul
	role="list"
	aria-label="Crates"
	data-arrival={isArrival}
	out:fade|global={{ duration: moveTime(300) }}
>
	{#each crates as crate, i (crate.id)}
		<li style:--i={i}>
			<a data-crate={crate.id} href={resolve(toPath({ ...address, crateId: crate.id }))}>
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
							</Sleeve>
						</span>
					{/each}
				</span>

				<span class="front" data-piece="crate {crate.id}" data-fades-when-removed>
					<b>{crate.name}</b>

					<small>{crate.albums.length} {crate.albums.length === 1 ? 'album' : 'albums'}</small>
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: 1.5rem;
		align-content: start;
		margin: 0;
		padding: 1rem 1.5rem 3rem;
		overflow-y: auto;
		list-style: none;
	}

	a {
		display: block;
		padding-top: 3.6rem;
		color: var(--color-ice);
		text-decoration: none;
	}

	li {
		position: relative;
	}

	.covers {
		position: relative;
		display: grid;
		justify-items: center;
		aspect-ratio: 5 / 3;
		min-height: 0;
	}

	.cover {
		--rise: 3.4rem;
		--shrink: 22%;
		--sleeve-shadow: 0 0 transparent;
		grid-area: 1 / 1;
		width: 78%;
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

	.front {
		position: relative;
		z-index: 1;
		display: grid;
		justify-items: center;
		gap: 0.35rem;
		padding: 0.9rem 0.5rem;
		border: 1px solid color-mix(in srgb, var(--color-azure) 50%, transparent);
		border-bottom-width: 4px;
		border-radius: 6px;
		background: var(--crate-board);
		box-shadow: 0 -10px 24px rgb(4 8 22 / 0.65);
	}

	b {
		padding: 0.2rem 0.9rem;
		border-radius: 3px;
		background: var(--color-amber);
		color: var(--color-space-950);
		font: 700 1rem var(--font-display);
		text-align: center;
	}

	small {
		font-size: 0.85rem;
	}

	@media (max-width: 640px) {
		ul {
			grid-auto-flow: column;
			grid-template-columns: none;
			grid-auto-columns: 82%;
			align-content: center;
			padding: 1rem 9% 2rem;
			overflow: auto hidden;
			scroll-snap-type: x mandatory;
		}

		li {
			scroll-snap-align: center;
		}

		.covers {
			aspect-ratio: auto;
			height: min(44vw, 34dvh);
		}

		.cover {
			width: min(78%, 46dvh);
		}
	}
</style>
