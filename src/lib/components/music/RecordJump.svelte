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

	function drawLetteringOnceSoZoomingNeverRedrawsIt(canvas: HTMLCanvasElement) {
		const size = canvas.clientWidth * devicePixelRatio;
		canvas.width = size;
		canvas.height = size;
		const style = getComputedStyle(canvas);
		const nameFont = `${size * 0.11}px ${style.getPropertyValue('--font-logo')}`;
		const speedFont = `${size * 0.12}px ${style.getPropertyValue('--font-script')}`;
		const context = canvas.getContext('2d')!;

		function drawLine(text: string, middle: number) {
			const { fontBoundingBoxAscent, fontBoundingBoxDescent } = context.measureText(text);
			const baseline = middle * size + (fontBoundingBoxAscent - fontBoundingBoxDescent) / 2;
			context.fillText(text, size / 2, baseline);
		}

		function drawLettering() {
			context.textAlign = 'center';
			context.fillStyle = style.color;
			context.font = speedFont;
			drawLine('33⅓ RPM', 0.708);
			context.font = nameFont;
			context.shadowColor = 'rgb(255 255 255 / 0.6)';
			context.shadowOffsetY = devicePixelRatio;
			drawLine('Sweet', 0.216);
			drawLine('Tunes', 0.348);
		}
		void Promise.allSettled([nameFont, speedFont].map((font) => document.fonts.load(font))).then(
			drawLettering
		);
	}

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
			<canvas {@attach drawLetteringOnceSoZoomingNeverRedrawsIt}></canvas>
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
		background: url('$lib/music/brushed-metal.svg'), var(--spun-metal);
		box-shadow:
			inset 0 0 0 calc(var(--size) * 0.003) rgb(255 255 255 / 0.7),
			0 0 0 calc(var(--size) * 0.006) #15100b;
		color: var(--engraving);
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
