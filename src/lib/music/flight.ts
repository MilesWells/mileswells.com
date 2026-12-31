import { cubicInOut, cubicOut } from 'svelte/easing';
import { moveTime } from './motion.svelte.ts';
import { solidCrossfade } from './solid-crossfade.ts';

const MAX_STAGGER = 400;

export const [sendSleeve, receiveSleeve] = solidCrossfade({
	duration: (distance) => moveTime(Math.min(750, 320 + distance * 0.5)),
	easing: cubicInOut,
	fallback: (_node, { appearanceOrder }) => {
		if (appearanceOrder === undefined) return { duration: 0 };
		return {
			duration: moveTime(380),
			delay: moveTime(Math.min(appearanceOrder * 12, MAX_STAGGER)),
			easing: cubicOut,
			css: (t) => `opacity: ${t}; transform: scale(${0.6 + t * 0.4})`
		};
	}
});
