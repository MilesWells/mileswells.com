type Mark = { place: number; number: number | null };

export type Band = { name: string; unit: string; marks: Mark[] };

const FM_START = 88;
const FM_END = 108;
const FM_START_PLACE = 0.052;
const FM_END_PLACE = 0.948;

const isEvenMegahertz = (frequency: number) => frequency % 2 === 0;

const FM_MARKS: Mark[] = Array.from({ length: FM_END - FM_START + 1 }, (_, i) => {
	const frequency = FM_START + i;
	const progress = i / (FM_END - FM_START);
	return {
		place: FM_START_PLACE + progress * (FM_END_PLACE - FM_START_PLACE),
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

export const TUNER_BANDS: Band[] = [
	{ name: 'FM', unit: 'MHz', marks: FM_MARKS },
	{ name: 'AM', unit: 'kHz', marks: AM_MARKS }
];
