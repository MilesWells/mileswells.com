<script lang="ts">
	import { TUNER_BANDS } from '$lib/music/tuner-bands';
</script>

<div class="scale" aria-hidden="true">
	{#each TUNER_BANDS as { name, unit, marks } (name)}
		<div class="band" data-band={name}>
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
</div>

<style>
	.scale {
		position: relative;
		flex: 1.8;
		min-width: 0;
	}

	.band {
		--tick: 0.25rem;
		--long-tick: 0.45rem;
		display: grid;
		grid-template-columns: 1.6rem minmax(0, 1fr) 1.9rem;
		gap: 1.1rem;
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

	[data-band='FM'] .marks {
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

	[data-band='AM'] .mark {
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

	[data-band='FM'] .mark::after {
		bottom: 0;
	}

	[data-band='AM'] .mark::after {
		top: 0;
	}

	.scale::after {
		content: '';
		position: absolute;
		inset: -0.5rem auto -0.5rem 15%;
		z-index: 2;
		width: 2px;
		background: var(--needle);
		transition: left 0.7s cubic-bezier(0.3, 1.2, 0.4, 1);
	}

	:global(:focus-within) > .scale::after {
		left: 72%;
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

		.scale::after {
			inset-block: -0.1rem;
		}
	}
</style>
