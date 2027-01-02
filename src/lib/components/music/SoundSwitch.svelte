<script lang="ts">
	import { onMount } from 'svelte';
	import { playSound, sound, wakeSpeakerDuringClickOrKeyPress } from '$lib/music/sound.svelte';
	import ToggleLever from './ToggleLever.svelte';

	let isHydrated = $state(false);
	onMount(() => (isHydrated = true));

	function flip() {
		sound.isOn = !sound.isOn;
		void playSound('switch');
	}
</script>

<svelte:window
	onclickcapture={wakeSpeakerDuringClickOrKeyPress}
	onkeydowncapture={wakeSpeakerDuringClickOrKeyPress}
/>

<button type="button" role="switch" aria-checked={sound.isOn} disabled={!isHydrated} onclick={flip}>
	<ToggleLever name="Sound" isOn={sound.isOn} />
</button>

<style>
	button {
		padding: 0.3rem var(--switch-side, 1.3rem) 0.2rem;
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
