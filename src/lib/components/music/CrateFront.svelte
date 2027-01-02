<script lang="ts">
	import type { Crate } from '$lib/music/browse';

	let { crate }: { crate: Crate } = $props();
</script>

<span class="front" data-piece="crate {crate.id}" data-crate-part>
	<span class="boards"></span>

	<span class="card">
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

	.boards {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(rgb(255 220 170 / 0.4), transparent 2.5% 88%, rgb(0 0 0 / 0.5)),
			var(--walnut) 0 0 / 300cqw;
	}

	.boards::before {
		--shallow-front: 0.2;
		--hole-height: calc((var(--crate-front-ratio) - var(--shallow-front)) * 30cqw);
		content: '';
		position: absolute;
		inset: 3.7cqw 37% auto;
		height: var(--hole-height);
		border-radius: 99px;
		background: var(--crate-dark);
		box-shadow:
			inset 0 1cqw 1.2cqw #000,
			0 0.4cqw 0 rgb(255 225 180 / 0.35);
		opacity: calc((var(--crate-front-ratio) - var(--shallow-front)) * 12);
	}

	.front::before {
		--joint: 7cqw;
		--joint-shade: linear-gradient(90deg, rgb(0 0 0 / 0.15), transparent 70%, rgb(0 0 0 / 0.55))
			no-repeat;
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		background:
			var(--joint-shade) left / var(--joint) 100%,
			linear-gradient(270deg, rgb(0 0 0 / 0.15), transparent 70%, rgb(0 0 0 / 0.55)) no-repeat
				right / var(--joint) 100%,
			repeating-linear-gradient(rgb(30 12 4 / 0.55) 0 12.5%, rgb(255 200 140 / 0.1) 12.5% 25%),
			var(--walnut) 0 0 / 300cqw;
		clip-path: polygon(
			0 0,
			var(--joint) 0,
			var(--joint) 100%,
			calc(100% - var(--joint)) 100%,
			calc(100% - var(--joint)) 0,
			100% 0,
			100% 100%,
			0 100%
		);
	}

	.card {
		position: relative;
		z-index: 2;
		display: grid;
		justify-items: center;
		max-width: 84cqw;
		margin-top: calc((var(--crate-front-ratio) - 0.2) * 24cqw);
		padding: 0.5cqw 3.6cqw 0.9cqw;
		border: 1.1cqw solid;
		border-image: var(--brass) 1;
		background: var(--label-card);
		box-shadow:
			0 0.6cqw 1.2cqw rgb(0 0 0 / 0.6),
			inset 0 0.5cqw 0.8cqw rgb(0 0 0 / 0.35);
		color: var(--engraving);
		white-space: nowrap;
	}

	b {
		font: 700 8.6cqw/1 var(--font-note);
	}

	small {
		font: 600 5.3cqw/1 var(--font-note);
	}
</style>
