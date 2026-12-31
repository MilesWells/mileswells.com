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

	[data-format='cd'] {
		background: conic-gradient(
			#dfe7f2,
			#a9c8f5,
			#e9d6f7,
			#c9f3e4,
			#f7edc4,
			#dfe7f2,
			#9fb4d4,
			#dfe7f2,
			#a9c8f5,
			#f3d7e6,
			#dfe7f2
		);
		mask: radial-gradient(circle, transparent 0 7%, #000 7.4%);
	}

	[data-format='cd']::after {
		background: radial-gradient(
			circle,
			rgb(255 255 255 / 0.55) 0 17%,
			rgb(120 140 170 / 0.5) 17.4% 18%,
			transparent 18.4%
		);
	}
</style>
