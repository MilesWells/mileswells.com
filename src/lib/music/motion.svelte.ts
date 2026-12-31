import { prefersReducedMotion } from 'svelte/motion';

export const motion = {
	get isReduced(): boolean {
		return prefersReducedMotion.current;
	}
};

export const moveTime = (milliseconds: number) => (motion.isReduced ? 0 : milliseconds);
