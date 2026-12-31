import { sineInOut } from 'svelte/easing';
import { solidCrossfade } from './solid-crossfade.ts';

export const {
	leaveCrate: takeSleeveOutOfCrate,
	openFromCrate: openSleeveFromCrate,
	closeToCrate: closeSleeveToCrate,
	returnToCrate: returnSleeveToCrate
} = solidCrossfade({ easing: sineInOut });

export const {
	leaveCrate: takeNoteOutOfCrate,
	openFromCrate: openNoteFromCrate,
	closeToCrate: closeNoteToCrate,
	returnToCrate: returnNoteToCrate
} = solidCrossfade({ easing: sineInOut });
