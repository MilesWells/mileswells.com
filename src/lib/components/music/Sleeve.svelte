<script lang="ts">
	import type { Snippet } from 'svelte';
	import { hasCover, SMALLEST_COVER_IS_ENOUGH } from '$lib/music/albums';
	import type { Album } from '$lib/music/collection';
	import { toCloseUpSrcset, toCoverSrcset, toCoverUrl, COVER_WIDTHS } from '$lib/music/covers';

	let {
		album,
		sizes,
		loadsFirst = false,
		isCloseUp = false,
		children
	}: {
		album: Album;
		sizes: string;
		loadsFirst?: boolean;
		isCloseUp?: boolean;
		children?: Snippet;
	} = $props();

	const srcset = $derived(isCloseUp ? toCloseUpSrcset(album) : toCoverSrcset(album));

	const toLayers = (widths: number[]) =>
		widths.map((width) => `url(${toCoverUrl(album, width)})`).join(', ');
	const smallerCoversWhileCoverLoads = $derived.by(() => {
		if (isCloseUp) return toLayers(COVER_WIDTHS.toReversed());
		return sizes === SMALLEST_COVER_IS_ENOUGH ? undefined : toLayers([96]);
	});
</script>

<div class="sleeve" data-case={album.copy.format === 'vinyl' ? 'cardboard' : 'jewel'}>
	{#if hasCover(album)}
		<img
			src={toCoverUrl(album, 250)}
			{srcset}
			{sizes}
			alt=""
			width="250"
			height="250"
			loading={loadsFirst ? 'eager' : 'lazy'}
			fetchpriority={loadsFirst ? 'high' : 'auto'}
			decoding="async"
			draggable="false"
			style:background-image={smallerCoversWhileCoverLoads}
		/>
	{:else}
		<p>
			<b>{album.title}</b>

			{album.artist}
		</p>
	{/if}

	{@render children?.()}
</div>

<style>
	.sleeve {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		background: var(--color-space-900);
		border-radius: 2px;
		box-shadow:
			0 -1px 0 rgb(255 255 255 / 0.25),
			var(--sleeve-shadow, 0 10px 30px rgb(0 0 0 / 0.55));
		container-type: inline-size;
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: inherit;
		background-size: cover;
		object-fit: cover;
	}

	p {
		display: grid;
		place-content: center;
		gap: 0.3em;
		height: 100%;
		margin: 0;
		padding: 1em;
		border: 1px solid color-mix(in srgb, var(--color-azure) 45%, transparent);
		color: var(--color-ice);
		font-size: clamp(0.6rem, 8cqw, 1.5rem);
		line-height: 1.25;
		text-align: center;
		overflow-wrap: anywhere;
	}

	[data-case='jewel'] {
		--spine: 8.5%;
		--plastic-edge: 1.4%;
		padding: var(--plastic-edge) var(--plastic-edge) var(--plastic-edge) var(--spine);
		border-radius: 4px;
		background: linear-gradient(100deg, #39414f, #1a1f29 30% 70%, #39414f);
		outline: 1px solid rgb(207 232 255 / 0.35);
	}

	[data-case='jewel']::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: calc(var(--spine) - 0.6%);
		border-radius: inherit;
		background:
			linear-gradient(
				90deg,
				rgb(255 255 255 / 0.28),
				transparent 14% 62%,
				rgb(255 255 255 / 0.2) 74%,
				rgb(0 0 0 / 0.7) 82%
			),
			repeating-linear-gradient(#08090c 0 1.1cqw, #2b2f38 1.5cqw 1.7cqw, #08090c 2.1cqw);
	}

	[data-case='jewel']::after {
		content: '';
		position: absolute;
		inset: 0 0 0 var(--spine);
		background: linear-gradient(
			115deg,
			rgb(255 255 255 / 0.22),
			transparent 28% 70%,
			rgb(255 255 255 / 0.08)
		);
	}
</style>
