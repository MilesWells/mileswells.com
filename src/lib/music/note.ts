import { cubicInOut } from 'svelte/easing';
import { solidCrossfade } from './solid-crossfade.ts';

const MAX_LINE_LENGTH = 14;
const MAX_LINES = 2;

export function toLabelLines(note: string): string[] | null {
	const lines: string[] = [];
	for (const word of note.split(/\s+/)) {
		const last = lines.at(-1);
		if (last !== undefined && `${last} ${word}`.length <= MAX_LINE_LENGTH) {
			lines[lines.length - 1] = `${last} ${word}`;
		} else {
			lines.push(word);
		}
	}
	const fits = lines.length <= MAX_LINES && lines.every((line) => line.length <= MAX_LINE_LENGTH);
	return fits ? lines : null;
}

const appearOrDisappearAtOnce = () => ({ duration: 0 });

export const [sendNote, receiveNote] = solidCrossfade({
	easing: cubicInOut,
	fallback: appearOrDisappearAtOnce
});
