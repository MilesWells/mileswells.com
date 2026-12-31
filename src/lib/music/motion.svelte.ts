import { prefersReducedMotion } from 'svelte/motion';
import { browser } from '$app/environment';

type Choice = 'full' | 'reduced';

const STORAGE_KEY = 'sweet-tunes-motion';

function readSavedChoiceIfStorageIsAllowed(): Choice | null {
	if (!browser) return null;
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		return saved === 'full' || saved === 'reduced' ? saved : null;
	} catch {
		return null;
	}
}

function saveChoiceIfStorageIsAllowed(newChoice: Choice): void {
	try {
		localStorage.setItem(STORAGE_KEY, newChoice);
	} catch {
		return;
	}
}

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
