<script lang="ts">
	let { diagonal }: { diagonal: number } = $props();

	let stage: HTMLElement;
	let veil: HTMLElement;
	let tunnel: HTMLElement;
	let glow: HTMLElement;
	let stars: HTMLCanvasElement;
	let sky: HTMLElement;
	let disc: HTMLElement;
	let label: HTMLElement;
	let rim: HTMLElement;

	export const getPieces = () => ({ stage, veil, tunnel, sky, glow, stars, disc, label, rim });
</script>

<div
	class="stage"
	bind:this={stage}
	data-record-jump
	style:--diagonal="{diagonal}px"
	aria-hidden="true"
>
	<div class="veil" bind:this={veil}></div>

	<div class="disc" bind:this={disc}>
		<div class="label" bind:this={label}>Sweet Tunes</div>
	</div>

	<div class="rim" bind:this={rim}></div>

	<div class="tunnel" bind:this={tunnel}>
		<div class="sky" bind:this={sky}>
			<div class="glow" bind:this={glow}></div>

			<canvas bind:this={stars}></canvas>
		</div>
	</div>
</div>

<style>
	.stage {
		position: fixed;
		inset: 0 auto 0 0;
		z-index: 100;
		width: 100vw;
		overflow: hidden;
		contain: strict;
	}

	.veil,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.veil,
	.disc,
	.rim,
	.tunnel {
		visibility: hidden;
	}

	.veil {
		background: var(--color-space-950);
	}

	.tunnel {
		--radius: calc(var(--diagonal) * 0.6);
	}

	.rim {
		--radius: calc(var(--diagonal) * 0.9);
	}

	.rim,
	.tunnel {
		position: absolute;
		inset: calc(50% - var(--radius)) calc(50vw - var(--radius));
		border-radius: 50%;
		will-change: transform;
	}

	.tunnel {
		overflow: hidden;
	}

	.sky {
		position: absolute;
		inset: calc(50% - 50vh) calc(50% - 50vw);
		background: radial-gradient(circle, var(--color-space-900), var(--color-space-950) 70%);
		will-change: transform;
	}

	.glow {
		position: absolute;
		inset: calc(50% - 60vmax) calc(50% - 60vmax);
		border-radius: 50%;
		background: radial-gradient(
			circle,
			#fff,
			color-mix(in srgb, var(--color-ice) 90%, transparent) 6%,
			color-mix(in srgb, var(--color-cyan) 50%, transparent) 16%,
			color-mix(in srgb, var(--color-cobalt) 28%, transparent) 34%,
			transparent 66%
		);
	}

	.disc {
		position: absolute;
		inset: calc(50% - var(--diagonal) / 2) calc(50% - var(--diagonal) / 2);
		border-radius: 50%;
		background:
			repeating-radial-gradient(circle, transparent 0 5px, rgb(0 0 0 / 0.5) 6px 8px),
			radial-gradient(
				circle,
				transparent 17%,
				#101218 17.2% 19%,
				transparent 19.2% 30%,
				#0b0d12 30.2% 30.7%,
				transparent 31% 47%,
				#101218 47.5%
			),
			conic-gradient(from 20deg, #15171d, #4a5470 8%, #15171d 17% 48%, #3f496a 57%, #15171d 67%);
		box-shadow: 0 0 120px rgb(0 0 0 / 0.8);
		will-change: transform;
	}

	.label {
		position: absolute;
		inset: 33%;
		padding-top: 7%;
		border-radius: 50%;
		background:
			radial-gradient(
				circle,
				var(--color-ice) 0 2%,
				var(--color-space-950) 2.4% 3%,
				transparent 3.3%
			),
			radial-gradient(
				circle,
				transparent 0 60%,
				color-mix(in srgb, var(--color-space-950) 25%, transparent) 60.4% 61%,
				transparent 61.4%
			),
			linear-gradient(var(--color-amber) 58%, var(--color-cobalt) 58%);
		color: var(--color-space-950);
		font: 700 calc(var(--diagonal) * 0.036) / 1.5 var(--font-display);
		text-align: center;
	}

	.rim {
		background: radial-gradient(
			circle closest-side,
			#fff 66.8%,
			color-mix(in srgb, var(--color-cyan) 80%, transparent) 67.8%,
			color-mix(in srgb, var(--color-cobalt) 45%, transparent) 76%,
			transparent
		);
	}
</style>
