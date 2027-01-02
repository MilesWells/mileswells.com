<script lang="ts">
	import type { Copy } from '$lib/music/collection';
	import ExternalLinkIcon from '../icons/ExternalLinkIcon.svelte';

	let { copy }: { copy: Copy } = $props();
</script>

<a
	href="https://www.discogs.com/release/{copy.releaseId}"
	target="_blank"
	rel="noopener noreferrer"
>
	<span class="heading">
		<b>Pressing Details</b>

		<span class="destination">
			Discogs

			<ExternalLinkIcon />

			<span class="for-screen-readers">(opens in a new tab)</span>
		</span>
	</span>

	<dl>
		<div>
			<dt>Pressed</dt>

			<dd>{copy.pressingYear ?? copy.pressingYearEstimate ?? 'Unknown'}</dd>
		</div>

		<div>
			<dt>Label</dt>

			<dd>{copy.label}</dd>
		</div>
	</dl>
</a>

<style>
	a {
		position: relative;
		display: block;
		flex: none;
		margin: 0.9rem 0;
		border: 2px solid var(--dial-glass-edge);
		border-radius: 3px;
		background: var(--dial-glass);
		box-shadow: 0 1px 0 rgb(255 255 255 / 0.7);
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

	dt {
		font-size: 0.75rem;
	}

	dd {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
</style>
