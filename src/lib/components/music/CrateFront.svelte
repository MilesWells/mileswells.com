<script lang="ts">
	import type { Crate } from '$lib/music/browse';

	let { crate }: { crate: Crate } = $props();
</script>

<span class="front" data-piece="crate {crate.id}" data-crate-part>
	<span class="boards"></span>

	<span class="tape">
		<b>{crate.name}</b>

		<small>{crate.albums.length} {crate.albums.length === 1 ? 'album' : 'albums'}</small>
	</span>
</span>

<style>
	.front {
		position: absolute;
		inset: auto 0 0;
		z-index: 99999;
		display: grid;
		place-items: center;
		aspect-ratio: 1 / var(--crate-front-ratio);
		container-type: inline-size;
		transform-origin: bottom;
		pointer-events: none;
	}

	.boards,
	.boards::before {
		position: absolute;
		inset: 0;
	}

	.boards {
		--slat: 22%;
		--gap: 5%;
		--slat-light: linear-gradient(rgb(255 255 255 / 0.28), transparent 12% 80%, rgb(0 0 0 / 0.35))
			no-repeat;
		background:
			var(--slat-light) top / 100% var(--slat),
			var(--slat-light) center / 100% calc(100% - 2 * (var(--slat) + var(--gap))),
			var(--slat-light) bottom / 100% var(--slat),
			var(--pine) 0 0 / 300cqw;
		clip-path: polygon(
			0 0,
			100% 0,
			100% var(--slat),
			0 var(--slat),
			0 calc(var(--slat) + var(--gap)),
			100% calc(var(--slat) + var(--gap)),
			100% calc(100% - var(--slat) - var(--gap)),
			0 calc(100% - var(--slat) - var(--gap)),
			0 calc(100% - var(--slat)),
			100% calc(100% - var(--slat)),
			100% 100%,
			0 100%
		);
	}

	.front::before {
		--post: 8cqw;
		--nail: radial-gradient(circle, #f1ece0, #77705f 40%, #2a1a0b 62%, transparent 70%) no-repeat;
		--nail-size: 3.4cqw 3.4cqw;
		--post-light: linear-gradient(
				90deg,
				rgb(255 255 255 / 0.2),
				transparent 15% 75%,
				rgb(0 0 0 / 0.4)
			)
			no-repeat;
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		background:
			var(--nail) 2.3cqw 8% / var(--nail-size),
			var(--nail) 2.3cqw 50% / var(--nail-size),
			var(--nail) 2.3cqw 92% / var(--nail-size),
			var(--nail) 94.3cqw 8% / var(--nail-size),
			var(--nail) 94.3cqw 50% / var(--nail-size),
			var(--nail) 94.3cqw 92% / var(--nail-size),
			var(--post-light) left / var(--post) 100%,
			var(--post-light) right / var(--post) 100%,
			var(--pine) 0 0 / 300cqw;
		clip-path: polygon(
			0 0,
			var(--post) 0,
			var(--post) 100%,
			calc(100% - var(--post)) 100%,
			calc(100% - var(--post)) 0,
			100% 0,
			100% 100%,
			0 100%
		);
	}

	.tape {
		position: relative;
		z-index: 2;
		display: grid;
		justify-items: center;
		max-width: 82cqw;
		padding: 0.4cqw 4cqw 0.8cqw;
		background: linear-gradient(90deg, rgb(0 0 0 / 0.12), transparent 4% 96%, rgb(0 0 0 / 0.12))
			var(--tape);
		box-shadow: 0 0.4cqw 1cqw rgb(0 0 0 / 0.45);
		color: var(--engraving);
		white-space: nowrap;
		rotate: -1deg;
	}

	b {
		font: 700 9.2cqw/1 var(--font-note);
	}

	small {
		font: 600 5.8cqw/1 var(--font-note);
	}
</style>
