import { cubicInOut } from 'svelte/easing';
import { moveTime } from './motion.svelte.ts';
import { solidCrossfade } from './solid-crossfade.ts';

export const [sendSleeve, receiveSleeve] = solidCrossfade({
	duration: (distance) => moveTime(Math.min(750, 320 + distance * 0.5)),
	easing: cubicInOut
});
