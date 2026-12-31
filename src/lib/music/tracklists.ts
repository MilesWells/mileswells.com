import type { Tracklists } from './collection.ts';

export const loadTracklists = (): Promise<Tracklists> =>
	import('./tracklists.json').then((module) => module.default);
