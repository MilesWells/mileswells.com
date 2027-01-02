<script lang="ts">
	import type { Crate } from '$lib/music/browse';

	let { crate }: { crate: Crate } = $props();
</script>

<span class="walls" aria-hidden="true" data-piece="walls {crate.id}" data-crate-part>
	<span class="floor"></span>

	<span class="back"></span>

	<span class="side"></span>

	<span class="rim"></span>

	<span class="side right"></span>

	<span class="rim right"></span>
</span>

<style>
	.walls {
		--back-inset: 12.5%;
		position: absolute;
		inset: auto 0 0;
		z-index: -99999;
		aspect-ratio: 1 / calc(var(--crate-front-ratio) + var(--crate-depth-ratio));
		container-type: inline-size;
		transform-origin: bottom;
		pointer-events: none;
	}

	.walls > * {
		--depth: calc(var(--crate-depth-ratio) * 100cqw);
		--back-height: 14cqw;
		--shade: rgb(0 0 0 / 0.5);
		position: absolute;
		inset: 0;
		background:
			linear-gradient(var(--shade), var(--shade)),
			var(--walnut) 0 0 / 300cqw;
	}

	.walls > .floor {
		background: var(--crate-dark);
		clip-path: polygon(
			var(--back-inset) var(--back-height),
			calc(100% - var(--back-inset)) var(--back-height),
			95% var(--depth),
			99% var(--depth),
			99% 99%,
			1% 99%,
			1% var(--depth),
			5% var(--depth)
		);
	}

	.walls > .back {
		inset: 0 var(--back-inset) auto;
		height: var(--back-height);
	}

	.side {
		clip-path: polygon(
			0 var(--depth),
			var(--back-inset) 0,
			var(--back-inset) var(--back-height),
			5% var(--depth)
		);
	}

	.walls > .rim {
		--shade: rgb(255 255 255 / 0.12);
		clip-path: polygon(
			0 var(--depth),
			var(--back-inset) 0,
			calc(var(--back-inset) + 1.6%) 0,
			3.4% var(--depth)
		);
	}

	.right {
		transform: scaleX(-1);
	}
</style>
