<script lang="ts">
	import { resolve } from '$app/paths';
	import { toAllCratesPath, type Address } from '$lib/music/browse';
	import CratesIcon from '../icons/CratesIcon.svelte';

	let { address }: { address: Address } = $props();
</script>

<a href={resolve(toAllCratesPath(address))} data-leaves-crate>
	<span class="icon"><CratesIcon /></span>

	<span class="label">All Crates</span>
</a>

<style>
	a {
		display: block;
		width: max-content;
		padding: 0.6rem 1.1rem;
		border: 1px solid var(--plate-edge);
		border-radius: 4px;
		background: var(--plate-metal);
		box-shadow: var(--plate-up-shadow);
		color: var(--engraving);
		font-weight: 650;
		text-decoration: none;
	}

	a:hover {
		filter: brightness(1.08);
	}

	a:active {
		box-shadow: var(--plate-down-shadow);
	}

	.icon {
		display: none;
	}

	@media (max-width: 900px) {
		a {
			padding: 0.7rem;
		}

		.icon {
			display: block;
		}

		.label {
			position: absolute;
			clip-path: inset(50%);
		}
	}
</style>
