<script lang="ts">
	import type { Copy, Format } from '$lib/music/collection';
	import ExternalLinkIcon from '../icons/ExternalLinkIcon.svelte';

	let { copy }: { copy: Copy } = $props();

	const FORMAT_NAMES: Record<Format, string> = { vinyl: 'Vinyl', cd: 'CD' };
</script>

<a
	href="https://www.discogs.com/release/{copy.releaseId}"
	target="_blank"
	rel="noopener noreferrer"
>
	<span class="heading">
		<b>This Exact Pressing</b>

		<span class="destination">
			Discogs

			<ExternalLinkIcon />

			<span class="for-screen-readers">(opens in a new tab)</span>
		</span>
	</span>

	<dl>
		<div>
			<dt>Format</dt>

			<dd>{FORMAT_NAMES[copy.format]}</dd>
		</div>

		<div>
			<dt>Pressed</dt>

			<dd>{copy.pressingYear ?? 'Unknown'}</dd>
		</div>

		<div>
			<dt>Label</dt>

			<dd>{copy.label}</dd>
		</div>

		<div class="edition">
			<dt>Edition</dt>

			<dd>{copy.formatDetails}</dd>
		</div>
	</dl>
</a>

<style>
	a {
		position: relative;
		display: block;
		margin: 1.1rem 0;
		border: 1px solid;
		border-radius: 3px;
		background: var(--dial-glass);
		color: var(--cutout);
		text-decoration: none;
		isolation: isolate;
	}

	a::after {
		content: '';
		position: absolute;
		inset: -1px;
		z-index: 1;
		background:
			radial-gradient(40% 130% at 25% 50%, var(--backlight-bright), transparent),
			linear-gradient(
				90deg,
				var(--backlight-dimmest-for-text) calc(100% - 0.8rem),
				var(--backlight-between-lamps)
			);
		mix-blend-mode: multiply;
		pointer-events: none;
	}

	a:hover .destination {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.heading {
		display: flex;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
		padding: 0.5rem 0.9rem;
		border-bottom: 1px solid;
		font-size: 0.85rem;
	}

	.destination {
		display: flex;
		gap: 0.35rem;
		align-items: center;
	}

	.for-screen-readers {
		position: absolute;
		clip-path: inset(50%);
		width: 1px;
		height: 1px;
		overflow: hidden;
		white-space: nowrap;
	}

	dl {
		display: grid;
		grid-template-columns: auto auto minmax(0, 1fr);
		gap: 0.5rem 1.4rem;
		margin: 0;
		padding: 0.6rem 0.9rem 0.7rem;
	}

	.edition {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
		grid-column: 1 / -1;
	}

	dt {
		font-size: 0.75rem;
	}

	dd {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.edition dd {
		font-size: 0.85rem;
		font-weight: 400;
	}
</style>
