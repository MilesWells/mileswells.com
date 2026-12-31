import { prefersReducedMotion } from 'svelte/motion';
import {
	readSavedChoiceIfStorageIsAllowed,
	saveChoiceIfStorageIsAllowed
} from './motion-choice.ts';

let choice = $state(readSavedChoiceIfStorageIsAllowed());

export const motion = {
	get isReduced(): boolean {
		const isReducedBySystem = prefersReducedMotion.current;
		return choice ? choice === 'reduced' : isReducedBySystem;
	},
	set isReduced(isReduced: boolean) {
		choice = isReduced ? 'reduced' : 'full';
		saveChoiceIfStorageIsAllowed(choice);
	}
};

export const moveTime = (milliseconds: number) => (motion.isReduced ? 0 : milliseconds);
