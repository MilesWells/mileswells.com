<script lang="ts">
	import type { Counts } from '$lib/music/browse';

	let { counts }: { counts: Counts } = $props();
</script>

<p>
	<span>{counts.albums} {counts.albums === 1 ? 'album' : 'albums'}</span>

	<span>{counts.artists} {counts.artists === 1 ? 'artist' : 'artists'}</span>
</p>

<style>
	p {
		display: grid;
		flex: none;
		gap: 0.35rem;
		width: 8.6rem;
		margin: 0;
		padding-left: 1.2rem;
		border-left: 1px solid;
		font: 400 0.72rem/1.5 var(--font-dial-text);
		white-space: nowrap;
	}

	@media (max-width: 1240px) {
		p {
			display: none;
		}
	}
</style>
