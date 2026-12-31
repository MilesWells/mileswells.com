<script lang="ts">
	import { resolve } from '$app/paths';
	import { toPath, type Address, type Crate } from '$lib/music/browse';
	import type { Album } from '$lib/music/collection';
	import Sleeve from './Sleeve.svelte';

	let { crates, address }: { crates: Crate[]; address: Address } = $props();

	const COVERS_PER_CRATE = 4;

	function pickCoversAcrossTheCrate(albums: Album[]): Album[] {
		const count = Math.min(COVERS_PER_CRATE, albums.length);
		return Array.from({ length: count }, (_, i) => albums[Math.floor((i * albums.length) / count)]);
	}
</script>

<ul role="list" aria-label="Crates">
	{#each crates as crate (crate.id)}
		<li>
			<a href={resolve(toPath({ ...address, crateId: crate.id }))}>
				<span class="covers">
					{#each pickCoversAcrossTheCrate(crate.albums) as album, depth (album.id)}
						<span class="cover" style:--depth={depth}>
							<Sleeve {album} sizes="(max-width: 640px) 60vw, 200px" />
						</span>
					{/each}
				</span>

				<span class="front">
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
		padding-top: 2.6rem;
		color: var(--color-ice);
		text-decoration: none;
	}

	.covers {
		display: grid;
		justify-items: center;
		height: 8.5rem;
	}

	.cover {
		grid-area: 1 / 1;
		z-index: calc(10 - var(--depth));
		width: 78%;
		translate: 0 calc(var(--depth) * -0.8rem);
		scale: calc(1 - var(--depth) * 0.06);
		transform-origin: top;
		filter: brightness(calc(1 - var(--depth) * 0.14));
		transition: translate 0.25s;
	}

	a:hover .cover,
	a:focus-visible .cover {
		translate: 0 calc(var(--depth) * -0.8rem - 0.7rem);
	}

	.front {
		position: relative;
		z-index: 11;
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
			height: min(44vw, 34dvh);
		}

		.cover {
			width: min(78%, 46dvh);
		}
	}
</style>
