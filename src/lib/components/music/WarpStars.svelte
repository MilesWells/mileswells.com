<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import { motion } from '$lib/music/motion.svelte';

	let { streaksOnChangeOf }: { streaksOnChangeOf: string } = $props();

	const STAR_COUNT = 170;
	const DRIFT = 0.00012;

	const speed = new Tween(0, { duration: 1700, easing: cubicOut });
	let lastValue: string | undefined;

	$effect(() => {
		const isFirst = lastValue === undefined;
		if (lastValue === streaksOnChangeOf) return;
		lastValue = streaksOnChangeOf;
		if (isFirst || motion.isReduced) return;
		speed.set(1, { duration: 400 }).then(() => speed.set(0));
	});

	type Star = { x: number; y: number; depth: number };

	const NEAREST_DEPTH = 0.05;

	const createStars = (): Star[] =>
		Array.from({ length: STAR_COUNT }, () => ({
			x: Math.random() - 0.5,
			y: Math.random() - 0.5,
			depth: NEAREST_DEPTH + Math.random() * (1 - NEAREST_DEPTH)
		}));

	function drawTrail(context: CanvasRenderingContext2D, star: Star, tailDepth: number) {
		const { width, height } = context.canvas;
		const project = (depth: number) =>
			[(0.5 + (star.x / depth) * 0.5) * width, (0.5 + (star.y / depth) * 0.5) * height] as const;
		const [x, y] = project(star.depth);
		context.strokeStyle = `rgb(207 232 255 / ${0.75 * (1 - star.depth) + 0.12})`;
		context.lineWidth = 1.6 * (1 - star.depth) + 0.5;
		context.beginPath();
		context.moveTo(...project(tailDepth));
		context.lineTo(x + 0.1, y);
		context.stroke();
	}

	function animateStars(canvas: HTMLCanvasElement) {
		const context = canvas.getContext('2d')!;
		const stars = createStars();

		function draw(streak: number, drift: number) {
			context.clearRect(0, 0, canvas.width, canvas.height);
			context.lineCap = 'round';
			for (const star of stars) {
				const tailDepth = Math.min(1, star.depth + streak * 0.032);
				star.depth -= drift + streak * 0.008;
				if (star.depth < NEAREST_DEPTH) {
					star.depth = 1;
					continue;
				}
				drawTrail(context, star, tailDepth);
			}
		}

		function resize() {
			canvas.width = innerWidth;
			canvas.height = innerHeight;
			draw(0, 0);
		}
		resize();
		addEventListener('resize', resize);

		$effect(() => {
			if (motion.isReduced) return;
			let frameId = requestAnimationFrame(function frame() {
				draw(speed.current, DRIFT);
				frameId = requestAnimationFrame(frame);
			});
			return () => cancelAnimationFrame(frameId);
		});

		return () => removeEventListener('resize', resize);
	}
</script>

<canvas {@attach animateStars} aria-hidden="true"></canvas>

<style>
	canvas {
		position: fixed;
		inset: 0;
		z-index: -1;
		pointer-events: none;
	}
</style>
