<script lang="ts">
	import { resolve } from '$app/paths';
	import { toAllCratesPath, type Address } from '$lib/music/browse';
	import CratesIcon from '../icons/CratesIcon.svelte';

	let { address }: { address: Address } = $props();
</script>

<a href={resolve(toAllCratesPath(address))} data-leaves-crate>
	<span class="knob"><CratesIcon /></span>

	<span class="label">All Crates</span>
</a>

<style>
	a {
		display: flex;
		gap: 0.7rem;
		align-items: center;
		width: max-content;
		border-radius: 1.45rem;
		color: var(--color-ice);
		font-weight: 600;
		text-decoration: none;
	}

	.knob {
		display: grid;
		place-items: center;
		width: 2.9rem;
		height: 2.9rem;
		border-radius: 50%;
		background: var(--spun-metal);
		box-shadow: var(--button-up-shadow);
		color: var(--engraving);
	}

	.label {
		padding-right: 0.8rem;
	}

	a:hover .knob {
		filter: brightness(1.12);
	}

	a:active .knob {
		box-shadow: var(--button-down-shadow);
		scale: 0.95;
	}

	@media (max-width: 900px) {
		.label {
			position: absolute;
			clip-path: inset(50%);
		}
	}
</style>
