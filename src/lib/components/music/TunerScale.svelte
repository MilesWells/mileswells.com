<script lang="ts">
	import type { Grouping } from '$lib/music/browse';
	import {
		RADIO_BANDS,
		toPlaceOfRecord,
		toRecordAtPlace,
		toYearBands
	} from '$lib/music/tuner-bands';
	import { tuner } from '$lib/music/tuner.svelte';

	let { grouping }: { grouping: Grouping } = $props();

	const PLACE_AT_REST = 0.11;

	const crate = $derived(tuner.crate);
	const bands = $derived(crate && grouping === 'decade' ? toYearBands(crate.albums) : RADIO_BANDS);

	let isTuning = $state(false);
	const place = $derived.by(() => {
		if (!crate) return PLACE_AT_REST;
		const record = isTuning ? crate.target : crate.position;
		return toPlaceOfRecord(record, crate.albums.length);
	});

	const frontAlbum = $derived(crate?.albums[crate.front]);

	function tuneTo({ clientX, currentTarget }: PointerEvent & { currentTarget: HTMLElement }) {
		if (!crate) return;
		const { left, width } = currentTarget.getBoundingClientRect();
		crate.moveTo(toRecordAtPlace((clientX - left) / width, crate.albums.length));
	}

	function startTuning(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		isTuning = true;
		tuneTo(event);
	}

	function stopTuning() {
		isTuning = false;
		crate?.settle();
	}
</script>

<div class="scale">
	{#each bands as { name, unit, marks } (name)}
		<div class="band" aria-hidden="true">
			<span class="name">{name}</span>

			<div class="marks">
				{#each marks as { place, number } (place)}
					<span
						class="mark"
						data-is-numbered={number !== null}
						style:left="{(place * 100).toFixed(2)}%">{number}</span
					>
				{/each}
			</div>

			<span class="name">{unit}</span>
		</div>
	{/each}

	<span
		class="tuner"
		role="slider"
		tabindex={crate ? 0 : -1}
		aria-hidden={crate ? undefined : 'true'}
		aria-label="Tune to a record"
		aria-valuemin={1}
		aria-valuemax={crate?.albums.length}
		aria-valuenow={(crate?.front ?? 0) + 1}
		aria-valuetext={frontAlbum && `${frontAlbum.title}, ${frontAlbum.artist}`}
		onpointerdown={startTuning}
		onpointermove={(event) => isTuning && tuneTo(event)}
		onlostpointercapture={stopTuning}
	>
		<span class="needle" style:left="{(place * 100).toFixed(2)}%"></span>
	</span>
</div>

<style>
	.scale {
		--band-name: 1.6rem;
		--band-unit: 1.9rem;
		--band-gap: 1.1rem;
		position: relative;
		flex: 1.8;
		min-width: 0;
	}

	.band {
		--tick: 0.25rem;
		--long-tick: 0.45rem;
		display: grid;
		grid-template-columns: var(--band-name) minmax(0, 1fr) var(--band-unit);
		gap: var(--band-gap);
	}

	.name {
		font: 400 0.6rem/1.7rem var(--font-dial-text);
	}

	.name:last-child {
		text-align: right;
	}

	.marks {
		position: relative;
		height: 2.05rem;
	}

	.band:first-child .marks {
		border-bottom: 2px solid;
	}

	.mark {
		position: absolute;
		inset-block: 0;
		display: flex;
		justify-content: center;
		width: 0;
		font: 400 1.5rem/1 var(--font-dial-numbers);
		letter-spacing: 0.04em;
	}

	.band:last-of-type .mark {
		align-items: end;
	}

	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		width: 1px;
		height: var(--tick);
		background: currentColor;
	}

	.mark[data-is-numbered='true']::after {
		height: var(--long-tick);
	}

	.band:first-child .mark::after {
		bottom: 0;
	}

	.band:last-of-type .mark::after {
		top: 0;
	}

	.tuner {
		position: absolute;
		inset: -0.7rem calc(var(--band-unit) + var(--band-gap)) -0.7rem
			calc(var(--band-name) + var(--band-gap));
		cursor: ew-resize;
		touch-action: none;
	}

	.tuner[aria-hidden] {
		pointer-events: none;
	}

	.tuner:focus-visible {
		outline: 2px solid var(--cutout);
		outline-offset: -2px;
	}

	.needle {
		position: absolute;
		inset-block: 0.2rem;
		z-index: 2;
		width: 2px;
		margin-left: -1px;
		background: var(--needle);
	}

	.tuner[aria-hidden] .needle {
		transition: left 0.7s cubic-bezier(0.3, 1.2, 0.4, 1);
	}

	:global(.dial:has(input:focus)) .tuner[aria-hidden] .needle {
		left: 72% !important;
	}

	@media (max-width: 820px) {
		.scale {
			position: absolute;
			inset: auto 0.8rem 0.3rem;
		}

		.band {
			--tick: 0.2rem;
			--long-tick: 0.35rem;
			display: block;
		}

		.name {
			display: none;
		}

		.marks {
			height: 0.4rem;
		}

		.mark {
			font-size: 0;
		}

		.tuner {
			inset: -0.45rem 0 -0.3rem;
		}

		.needle {
			inset-block: 0.35rem 0.2rem;
		}
	}
</style>
