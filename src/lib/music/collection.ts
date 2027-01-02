export const GENRE_CRATES = [
	'Pop & Soft Rock',
	'Metal & Hard Rock',
	'Prog',
	'Folk & Country',
	'Blues & Southern',
	'Arena Rock',
	'Alternative & Indie',
	'Jazz & Fusion',
	'Soul, Funk & Hip-Hop',
	'Electronic & Synth',
	'Sixties & Psych',
	'Latin',
	'Soundtracks & Comedy'
] as const;

export type GenreCrate = (typeof GENRE_CRATES)[number];

export type Format = 'vinyl' | 'cd';

export type Copy = {
	releaseId: number;
	format: Format;
	formatDetails: string;
	label: string;
	pressingYear: number | null;
	pressingYearEstimate?: string;
	note?: string;
};

export type Album = {
	id: string;
	artist: string;
	filingName: string;
	title: string;
	originalYear: number | null;
	styles: string[];
	genreCrate: GenreCrate;
	isFeatured?: boolean;
	copy: Copy;
};

export type Track = { position: string; title: string; duration: string };

export type Tracklists = Record<Album['id'], Track[]>;
