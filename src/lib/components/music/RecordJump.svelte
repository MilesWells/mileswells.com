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
		<div class="label" bind:this={label}>
			<div class="faceplate">
				<span class="name">Sweet Tunes</span>

				<span class="speed">33⅓ RPM</span>

				<div class="dial">
					{#each [88, 92, 96, 100, 104, 108] as frequency (frequency)}
						<span>{frequency}</span>
					{/each}
				</div>
			</div>
		</div>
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
		--size: calc(var(--diagonal) * 0.34);
		position: absolute;
		inset: 33%;
		border-radius: 50%;
		background:
			radial-gradient(
				closest-side,
				transparent 91%,
				rgb(0 0 0 / 0.55) 91.5%,
				transparent 95%,
				rgb(255 214 160 / 0.35) 99%,
				#15100b
			),
			url('$lib/music/walnut.svg') center / cover #824725;
	}

	.label::after {
		content: '';
		position: absolute;
		inset: calc(50% - var(--size) * 0.03);
		border-radius: 50%;
		background: radial-gradient(
			closest-side,
			var(--color-space-950) 46%,
			#15100b 50%,
			#f7f4ec 54%,
			#a8a296 92%,
			#4f493d
		);
	}

	.faceplate {
		position: absolute;
		inset: 5%;
		overflow: hidden;
		border-radius: 50%;
		background: url('$lib/music/brushed-metal.svg'), var(--spun-metal);
		box-shadow:
			inset 0 0 0 calc(var(--size) * 0.003) rgb(255 255 255 / 0.7),
			0 0 0 calc(var(--size) * 0.006) #15100b;
		color: var(--engraving);
		text-align: center;
	}

	.name,
	.speed {
		position: absolute;
		inset-inline: 0;
	}

	.name {
		top: 11%;
		padding-inline: 20%;
		font: 400 calc(var(--size) * 0.082) / 1.25 var(--font-logo);
		text-shadow: 0 1px 0 rgb(255 255 255 / 0.6);
	}

	.speed {
		bottom: 15%;
		font: 400 calc(var(--size) * 0.085) / 1.2 var(--font-script);
	}

	.dial {
		position: absolute;
		inset: 37% 0;
		display: grid;
		grid-template-columns: repeat(3, 1fr) 0.7fr repeat(3, 1fr);
		align-items: center;
		padding-inline: 5%;
		border-block: calc(var(--size) * 0.006) solid var(--dial-glass-edge);
		background: var(--dial-glass);
		color: var(--backlight-bright);
		font: 400 calc(var(--size) * 0.12) / 1 var(--font-dial-numbers);
		letter-spacing: 0.04em;
	}

	.dial span:nth-child(4) {
		grid-column: 5;
	}

	.dial::before {
		--tick: calc(var(--size) * 0.03);
		content: '';
		position: absolute;
		inset: 8% 4%;
		background:
			repeating-linear-gradient(90deg, currentColor 0 0.4%, transparent 0.4% 3.32%) top / 100%
				var(--tick) no-repeat,
			repeating-linear-gradient(90deg, currentColor 0 0.4%, transparent 0.4% 3.32%) bottom / 100%
				var(--tick) no-repeat;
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
