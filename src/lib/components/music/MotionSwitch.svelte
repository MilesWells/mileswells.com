<script lang="ts">
	import { onMount } from 'svelte';
	import { motion } from '$lib/music/motion.svelte';

	let isHydrated = $state(false);
	onMount(() => (isHydrated = true));
</script>

<button
	type="button"
	role="switch"
	aria-checked={!motion.isReduced}
	disabled={!isHydrated}
	onclick={() => (motion.isReduced = !motion.isReduced)}
>
	Motion
</button>

<style>
	button {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		padding: 0.3rem 0.4rem 0.2rem;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		line-height: 1.25;
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.5;
		pointer-events: none;
	}

	button::after {
		content: '';
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 50%;
		background: var(--spun-metal);
		box-shadow: var(--button-up-shadow);
		transition: scale 0.12s;
	}

	button:hover::after {
		filter: brightness(1.12);
	}

	button:active::after,
	button[aria-checked='true']::after {
		box-shadow: var(--button-down-shadow);
		scale: 0.9;
	}

	button[aria-checked='true']::after {
		background:
			var(--dial-light) center / 55% 55% no-repeat,
			var(--spun-metal);
	}
</style>
