import { browser } from '$app/environment';

export type MotionChoice = 'full' | 'reduced';

const STORAGE_KEY = 'sweet-tunes-motion';

export function readSavedChoiceIfStorageIsAllowed(): MotionChoice | null {
	if (!browser) return null;
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		return saved === 'full' || saved === 'reduced' ? saved : null;
	} catch {
		return null;
	}
}

export function saveChoiceIfStorageIsAllowed(newChoice: MotionChoice): void {
	try {
		localStorage.setItem(STORAGE_KEY, newChoice);
	} catch {
		return;
	}
}
