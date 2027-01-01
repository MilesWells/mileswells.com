<script lang="ts">
	import { asset } from '$app/paths';
	import { hasCover } from '$lib/music/albums';
	import type { Album, Format } from '$lib/music/collection';
	import { motion } from '$lib/music/motion.svelte';

	let { album, format }: { album: Album; format: Format } = $props();

	const label = $derived(
		hasCover(album) ? `url("${asset(`/music/covers/${album.id}-250.webp`)}")` : 'none'
	);
</script>

<div
	class="disc"
	data-format={format}
	data-spinning={!motion.isReduced}
	style:--label={label}
	aria-hidden="true"
></div>

<style>
	.disc {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		border-radius: 50%;
	}

	[data-spinning='true'] {
		animation: spin 5s linear infinite;
	}

	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}

	.disc::before,
	.disc::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
	}

	[data-format='vinyl'] {
		background: conic-gradient(
			from 20deg,
			#15171d,
			#3a3f4c 8%,
			#15171d 17% 48%,
			#343946 57%,
			#15171d 67%
		);
		box-shadow: 0 12px 40px rgb(0 0 0 / 0.65);
	}

	[data-format='vinyl']::before {
		inset: 33%;
		background:
			radial-gradient(circle, var(--color-space-950) 0 5%, transparent 6%),
			var(--label) center / cover,
			var(--color-cobalt);
	}

	[data-format='vinyl']::after {
		background:
			radial-gradient(circle, transparent 0 16.8%, #101218 17% 24%, transparent 24.2%),
			repeating-radial-gradient(circle, transparent 0 2px, rgb(0 0 0 / 0.42) 2.5px 3.5px);
		mask: radial-gradient(circle, transparent 0 16.8%, #000 17%);
	}

	[data-format='cd']::before {
		background:
			radial-gradient(
				closest-side,
				rgb(70 78 92 / 0.55) 41%,
				transparent 41.6% 96.6%,
				rgb(225 234 245 / 0.5) 97.2%
			),
			repeating-conic-gradient(
				from 32deg,
				#f4f6f9,
				#c3c8d0 3%,
				#b9a6c9 6%,
				#9db4d6 8.5%,
				#a3cdbd 11%,
				#d8d3a4 13%,
				#d3ae9e 15%,
				#9a9fa9 19%,
				#7f858f 27%,
				#a4a9b2 36%,
				#d0ab9f 39%,
				#d6d2a6 41%,
				#a2ccbe 43%,
				#9cb3d6 45%,
				#c5cad2 47.5%,
				#f4f6f9 50%
			);
		mask: radial-gradient(closest-side, transparent 37.6%, #000 38.2%);
	}

	[data-format='cd']::after {
		background: radial-gradient(
			closest-side,
			rgb(235 242 250 / 0.75) 13.4%,
			rgb(190 205 225 / 0.22) 14.4% 26.5%,
			rgb(235 242 250 / 0.65) 27.4% 28.4%,
			rgb(190 205 225 / 0.3) 29.4% 36.6%,
			rgb(235 242 250 / 0.6) 37.6% 38.2%,
			transparent 38.6%
		);
		mask: radial-gradient(closest-side, transparent 12.2%, #000 12.8%);
	}
</style>
