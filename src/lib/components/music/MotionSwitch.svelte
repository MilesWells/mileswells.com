<script lang="ts">
	import { onMount } from 'svelte';
	import { motion } from '$lib/music/motion.svelte';
	import ToggleLever from './ToggleLever.svelte';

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
	<ToggleLever name="Motion" isOn={!motion.isReduced} />
</button>

<style>
	button {
		padding: 0.3rem 1.3rem 0.2rem;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.5;
		pointer-events: none;
	}
</style>
