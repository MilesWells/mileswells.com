<script lang="ts">
	import './layout.css';
	import type { Snippet } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import Starfield from '$lib/components/Starfield.svelte';
	import { animatePageChange } from '$lib/page-change';

	let { children }: { children: Snippet } = $props();

	onNavigate(animatePageChange);
</script>

<Starfield />

{@render children()}
