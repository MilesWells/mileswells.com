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

	<span></span>
</button>

<style>
	button {
		display: inline-flex;
		gap: 0.5rem;
		align-items: center;
		padding: 0.4rem 0;
		border: 0;
		background: none;
		color: var(--color-ice);
		font: inherit;
		font-size: 0.9rem;
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.5;
		pointer-events: none;
	}

	button:hover {
		color: var(--color-cyan);
	}

	span {
		display: block;
		width: 2.4rem;
		padding: 2px;
		border: 1px solid var(--color-azure);
		border-radius: 99px;
		background: var(--color-space-950);
	}

	span::before {
		content: '';
		display: block;
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		background: var(--color-azure);
		transition: translate 0.2s;
	}

	button[aria-checked='true'] span::before {
		background: var(--color-amber);
		translate: calc(2.4rem - 1rem - 6px) 0;
	}
</style>
