type Mark = { place: number; number: number | null };

export type Band = { name: string; unit: string; marks: Mark[] };

type Station = { frequency: number; place: number };

const FM_STATIONS: Station[] = [
	{ frequency: 88, place: 0.052 },
	{ frequency: 108, place: 0.948 }
];

const AM_STATIONS: Station[] = [
	{ frequency: 540, place: 0.089 },
	{ frequency: 600, place: 0.202 },
	{ frequency: 700, place: 0.339 },
	{ frequency: 800, place: 0.43 },
	{ frequency: 900, place: 0.518 },
	{ frequency: 1000, place: 0.6 },
	{ frequency: 1200, place: 0.716 },
	{ frequency: 1400, place: 0.823 },
	{ frequency: 1600, place: 0.93 }
];

const FM_STEP = 0.5;
const AM_STEP = 20;

const isEvenMegahertz = (frequency: number) => frequency % 2 === 0;
const isAmStation = (kilohertz: number) =>
	AM_STATIONS.some(({ frequency }) => frequency === kilohertz);

const toMarksUpTo =
	(step: number, isNumbered: (frequency: number) => boolean) =>
	(end: Station, index: number, stations: Station[]): Mark[] => {
		const start = stations[index - 1];
		if (!start) return [{ place: end.place, number: end.frequency }];
		const steps = (end.frequency - start.frequency) / step;
		return Array.from({ length: steps }, (_, i) => {
			const frequency = start.frequency + (i + 1) * step;
			return {
				place: start.place + ((i + 1) / steps) * (end.place - start.place),
				number: isNumbered(frequency) ? frequency : null
			};
		});
	};

export const TUNER_BANDS: Band[] = [
	{ name: 'FM', unit: 'MHz', marks: FM_STATIONS.flatMap(toMarksUpTo(FM_STEP, isEvenMegahertz)) },
	{ name: 'AM', unit: 'kHz', marks: AM_STATIONS.flatMap(toMarksUpTo(AM_STEP, isAmStation)) }
];
