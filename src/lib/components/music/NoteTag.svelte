<script lang="ts">
	import type { Album } from '$lib/music/collection';
	import { returnNoteToCrate, takeNoteOutOfCrate } from '$lib/music/flight';
	import { moveTime } from '$lib/music/motion.svelte';
	import { toLabelLines } from '$lib/music/note';
	import { NOTE_LIFT_TIME, SLEEVE_FLIGHT_TIME } from '$lib/music/record-times';

	let { album }: { album: Album } = $props();

	const note = $derived(album.copies.find((copy) => copy.note)?.note);
</script>

{#if note}
	<span
		in:returnNoteToCrate|global={{ key: album.id, duration: moveTime(SLEEVE_FLIGHT_TIME) }}
		out:takeNoteOutOfCrate|global={{ key: album.id, duration: moveTime(NOTE_LIFT_TIME) }}
	>
		{#each toLabelLines(note) ?? ['story inside'] as line, i (i)}
			<b>{line}</b>
		{/each}
	</span>
{/if}

<style>
	span {
		position: absolute;
		right: 8%;
		bottom: calc(100% - 0.7em);
		width: max-content;
		max-width: 34cqw;
		padding: 0.3em 0.6em 0.9em;
		border-radius: 3px 3px 0 0;
		background: var(--color-amber);
		color: var(--color-space-950);
		font: 700 max(5.4cqw, 10px) / 1 var(--font-note);
		text-align: center;
		white-space: nowrap;
		transform: rotate(-3deg);
	}

	b {
		display: block;
		font-weight: inherit;
	}

	@container (max-width: 240px) {
		span {
			width: 24cqw;
			height: 1.6rem;
			padding: 0;
		}

		b {
			position: absolute;
			clip-path: inset(50%);
		}
	}
</style>
