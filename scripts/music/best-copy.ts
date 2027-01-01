import type { Copy } from '../../src/lib/music/collection.ts';

const yearUnknownLast = ({ pressingYear }: Copy) => pressingYear ?? Number.MAX_SAFE_INTEGER;

export const compareBestCopyFirst = (a: Copy, b: Copy) =>
	Number(Boolean(b.note)) - Number(Boolean(a.note)) ||
	Number(b.format === 'vinyl') - Number(a.format === 'vinyl') ||
	yearUnknownLast(a) - yearUnknownLast(b);
