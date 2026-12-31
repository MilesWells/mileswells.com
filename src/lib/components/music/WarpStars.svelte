<script lang="ts">
	import { motion } from '$lib/music/motion.svelte';
	import type { WarpStarsMessage } from '$lib/music/warp-stars';

	let { streaksOnChangeOf }: { streaksOnChangeOf: string } = $props();

	let worker: Worker;
	const send = (message: WarpStarsMessage, transfer: Transferable[] = []) =>
		worker.postMessage(message, transfer);

	const windowSize = () => ({ width: innerWidth, height: innerHeight });

	function drawStarsWhereABusyPageCannotStallThem(canvas: HTMLCanvasElement) {
		worker = new Worker(new URL('$lib/music/warp-stars.worker.ts', import.meta.url), {
			type: 'module'
		});
		const offscreen = canvas.transferControlToOffscreen();
		send({ type: 'show', canvas: offscreen, ...windowSize() }, [offscreen]);
		return () => worker.terminate();
	}

	$effect(() => {
		if (motion.isReduced) return;
		send({ type: 'move' });
		return () => send({ type: 'stop' });
	});

	let lastValue: string | undefined;
	$effect(() => {
		const isFirst = lastValue === undefined;
		if (lastValue === streaksOnChangeOf) return;
		lastValue = streaksOnChangeOf;
		if (!isFirst && !motion.isReduced) send({ type: 'streak' });
	});
</script>

<svelte:window onresize={() => send({ type: 'resize', ...windowSize() })} />

<canvas {@attach drawStarsWhereABusyPageCannotStallThem} aria-hidden="true"></canvas>

<style>
	canvas {
		position: fixed;
		inset: 0;
		z-index: -1;
		pointer-events: none;
	}
</style>
