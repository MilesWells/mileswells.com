import type { Album } from './collection.ts';

type Mark = { place: number; number: number | null };

export type Band = { name: string; unit: string; marks: Mark[] };

const FM_START = 88;
const FM_END = 108;
const FIRST_MARK_PLACE = 0.052;
const LAST_MARK_PLACE = 0.948;

const toPlace = (progress: number) =>
	FIRST_MARK_PLACE + progress * (LAST_MARK_PLACE - FIRST_MARK_PLACE);

const clampProgress = (progress: number) => Math.max(0, Math.min(1, progress));

export const toPlaceOfRecord = (index: number, recordCount: number) =>
	toPlace(clampProgress(index / Math.max(1, recordCount - 1)));

export const toRecordAtPlace = (place: number, recordCount: number) =>
	clampProgress((place - FIRST_MARK_PLACE) / (LAST_MARK_PLACE - FIRST_MARK_PLACE)) *
	(recordCount - 1);

const isEvenMegahertz = (frequency: number) => frequency % 2 === 0;

const FM_MARKS: Mark[] = Array.from({ length: FM_END - FM_START + 1 }, (_, i) => {
	const frequency = FM_START + i;
	return {
		place: toPlace(i / (FM_END - FM_START)),
		number: isEvenMegahertz(frequency) ? frequency : null
	};
});

const AM_MARKS: Mark[] = [
	{ number: 540, place: 0.089 },
	{ number: 600, place: 0.202 },
	{ number: 700, place: 0.339 },
	{ number: 800, place: 0.43 },
	{ number: 900, place: 0.518 },
	{ number: 1000, place: 0.6 },
	{ number: 1200, place: 0.716 },
	{ number: 1400, place: 0.823 },
	{ number: 1600, place: 0.93 }
];

const FM_BAND: Band = { name: 'FM', unit: 'MHz', marks: FM_MARKS };
const AM_BAND: Band = { name: 'AM', unit: 'kHz', marks: AM_MARKS };

export const RADIO_BANDS = [FM_BAND, AM_BAND];

const ROOM_FOR_A_YEAR = 0.06;

export function toYearBands(albumsByYear: Album[]): Band[] {
	const marks: Mark[] = [];
	let previousYear: number | null = null;
	let lastNumberedPlace = -Infinity;
	albumsByYear.forEach(({ originalYear }, index) => {
		if (originalYear === null || originalYear === previousYear) return;
		previousYear = originalYear;
		const place = toPlaceOfRecord(index, albumsByYear.length);
		const hasRoom = place - lastNumberedPlace >= ROOM_FOR_A_YEAR;
		if (hasRoom) lastNumberedPlace = place;
		marks.push({ place, number: hasRoom ? originalYear : null });
	});
	return marks.length > 0 ? [{ name: 'Year', unit: '', marks }, AM_BAND] : RADIO_BANDS;
}
