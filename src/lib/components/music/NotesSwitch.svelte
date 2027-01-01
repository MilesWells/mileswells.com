<script lang="ts">
	import ToggleLever from './ToggleLever.svelte';

	let { href, isOn }: { href: string; isOn: boolean } = $props();
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
<a {href} aria-current={isOn ? 'true' : undefined}><ToggleLever name="Notes" {isOn} /></a>

<style>
	a {
		padding: 0.3rem 1.3rem 0.2rem;
		color: inherit;
		text-decoration: none;
	}
</style>
