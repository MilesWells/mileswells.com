<script lang="ts">
	import type { Snippet } from 'svelte';
	import { asset } from '$app/paths';
	import { hasCover, SMALLEST_COVER_IS_ENOUGH } from '$lib/music/albums';
	import type { Album } from '$lib/music/collection';

	let {
		album,
		sizes,
		loadsFirst = false,
		children
	}: { album: Album; sizes: string; loadsFirst?: boolean; children?: Snippet } = $props();

	const isVinyl = $derived(album.copies.some((copy) => copy.format === 'vinyl'));
	const cover = $derived(`/music/covers/${album.id}`);
	const smallCoverWhileLargerOneLoads = $derived(
		sizes === SMALLEST_COVER_IS_ENOUGH ? undefined : `url(${asset(`${cover}-96.webp`)})`
	);
</script>

<div class="sleeve" data-case={isVinyl ? 'cardboard' : 'jewel'}>
	{#if hasCover(album)}
		<img
			src={asset(`${cover}-250.webp`)}
			srcset="{asset(`${cover}-96.webp`)} 96w, {asset(`${cover}-250.webp`)} 250w, {asset(
				`${cover}-500.webp`
			)} 500w"
			{sizes}
			alt=""
			width="250"
			height="250"
			loading={loadsFirst ? 'eager' : 'lazy'}
			fetchpriority={loadsFirst ? 'high' : 'auto'}
			decoding="async"
			draggable="false"
			style:background-image={smallCoverWhileLargerOneLoads}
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
		--spine: 3.6%;
		padding-left: var(--spine);
		border-radius: 4px;
		background: linear-gradient(rgb(150 175 205) 0 0) left / var(--spine) 100% no-repeat
			var(--color-space-900);
		outline: 1px solid rgb(207 232 255 / 0.35);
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
