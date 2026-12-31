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
		justify-self: end;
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
		width: 2.8rem;
		padding: 2px;
		border: 1px solid var(--key-edge);
		border-radius: 6px;
		background: var(--well);
		box-shadow: var(--well-shadow);
	}

	span::before {
		content: '';
		display: block;
		width: 1.3rem;
		height: 1.1rem;
		border-radius: 4px;
		background:
			linear-gradient(var(--lamp-off), var(--lamp-off)) center / 3px 60% no-repeat,
			var(--key-up);
		box-shadow: var(--key-up-shadow);
		transition: translate 0.2s;
	}

	button[aria-checked='true'] span::before {
		background:
			linear-gradient(var(--color-amber), var(--color-amber)) center / 3px 60% no-repeat,
			var(--key-up);
		translate: calc(2.8rem - 1.3rem - 6px) 0;
	}
</style>
