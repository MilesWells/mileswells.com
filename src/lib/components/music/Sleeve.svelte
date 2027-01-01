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

<div
	class="sleeve"
	data-case={album.copy.format === 'vinyl' ? 'cardboard' : 'jewel'}
	data-is-close-up={isCloseUp}
>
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
		--cloudiness: 0.72;
		--case-width: 14.2;
		--case-height: 12.5;
		--cover-size: 12;
		--spine-width: 1.2;
		--spine: calc(var(--spine-width) / var(--case-width) * 100%);
		--side-edge: calc(
			(var(--case-width) - var(--spine-width) - var(--cover-size)) / 2 / var(--case-width) * 100%
		);
		--top-edge: calc((var(--case-height) - var(--cover-size)) / 2 / var(--case-width) * 100%);
		aspect-ratio: var(--case-width) / var(--case-height);
		padding: var(--top-edge) var(--side-edge) var(--top-edge) calc(var(--spine) + var(--side-edge));
		border-radius: 3px;
		background:
			linear-gradient(
				168deg,
				rgb(255 255 255 / 0.34),
				rgb(255 255 255 / 0.05) 5% 21%,
				rgb(255 255 255 / 0.22) 27%,
				rgb(255 255 255 / 0.03) 36% 58%,
				rgb(255 255 255 / 0.15) 66%,
				rgb(255 255 255 / 0.04) 73% 88%,
				rgb(255 255 255 / 0.26)
			),
			rgb(104 118 135 / var(--cloudiness));
		outline: 1px solid rgb(225 236 248 / 0.4);
		outline-offset: -1px;
	}

	[data-case='jewel'][data-is-close-up='true'] {
		--cloudiness: 0.4;
		backdrop-filter: blur(5px);
	}

	[data-case='jewel'] > :is(img, p) {
		height: auto;
		aspect-ratio: 1;
		border-radius: 0;
		box-shadow:
			0 0 0 0.5px rgb(0 0 0 / 0.6),
			0 0 0.5cqw 0.15cqw rgb(0 0 0 / 0.45);
	}

	[data-case='jewel']::before {
		--ridges: 15;
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: var(--spine);
		border-radius: 3px 0 0 3px;
		background:
			linear-gradient(rgb(255 255 255 / 0.12), transparent 12% 88%, rgb(0 0 0 / 0.5)) no-repeat,
			linear-gradient(90deg, #050608 35%, #4b525f 52% 72%, #050608 90%) 0 0 /
				calc(100% / var(--ridges)) 100%;
	}

	[data-case='jewel']::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: linear-gradient(
			115deg,
			rgb(255 255 255 / 0.16),
			transparent 26% 72%,
			rgb(255 255 255 / 0.07)
		);
	}
</style>
