import { GENRE_CRATES, type Album, type Format } from './collection.ts';

export const GROUPINGS = ['genre', 'artist', 'decade'] as const;
export type Grouping = (typeof GROUPINGS)[number];

export type Layout = 'bin' | 'grid';

export type Crate = { id: string; name: string; albums: Album[] };

export type Address = {
	grouping: Grouping;
	crateId: string | null;
	layout: Layout;
	albumId: string | null;
	format: Format | null;
	hasNote: boolean;
	search: string;
};

export const START: Address = {
	grouping: 'genre',
	crateId: null,
	layout: 'bin',
	albumId: null,
	format: null,
	hasNote: false,
	search: ''
};

const oneOf = <Value extends string>(values: readonly Value[], text: string | null) =>
	values.find((value) => value === text) ?? null;

export function parseAddress(params: URLSearchParams): Address {
	return {
		grouping: oneOf(GROUPINGS, params.get('by')) ?? START.grouping,
		crateId: params.get('crate'),
		layout: params.get('layout') === 'grid' ? 'grid' : 'bin',
		albumId: params.get('record'),
		format: oneOf(['vinyl', 'cd'], params.get('format')),
		hasNote: params.has('notes'),
		search: params.get('q') ?? ''
	};
}

export function toPath(address: Address): '/sweet-tunes' | `/sweet-tunes?${string}` {
	const params = new URLSearchParams();
	if (address.grouping !== START.grouping) params.set('by', address.grouping);
	if (address.crateId) params.set('crate', address.crateId);
	if (address.layout !== START.layout) params.set('layout', address.layout);
	if (address.format) params.set('format', address.format);
	if (address.hasNote) params.set('notes', '1');
	if (address.search) params.set('q', address.search);
	if (address.albumId) params.set('record', address.albumId);
	return params.size > 0 ? `/sweet-tunes?${params}` : '/sweet-tunes';
}

export const toAllCratesPath = (address: Address) =>
	toPath({ ...address, crateId: null, search: '' });

const VARIOUS = 'Various';
const ALBUMS_FOR_OWN_CRATE = 5;

const compareNames = (a: string, b: string) => a.localeCompare(b, 'en');

const withoutThe = (title: string) => title.replace(/^The /, '');

const compareYearsUnknownLast = (a: Album, b: Album) =>
	(a.originalYear ?? Infinity) - (b.originalYear ?? Infinity) || 0;

const byArtist = (a: Album, b: Album) =>
	compareNames(a.filingName, b.filingName) ||
	compareYearsUnknownLast(a, b) ||
	compareNames(withoutThe(a.title), withoutThe(b.title));

const byYear = (a: Album, b: Album) => compareYearsUnknownLast(a, b) || byArtist(a, b);

function toCrates(albumsByName: Map<string, Album[]>): Crate[] {
	return [...albumsByName].map(([name, albums]) => ({
		id: name
			.normalize('NFKD')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-'),
		name,
		albums
	}));
}

function groupByGenre(albums: Album[]): Crate[] {
	const albumsByGenre = Map.groupBy(albums.toSorted(byArtist), (album) => album.genreCrate);
	return toCrates(new Map(GENRE_CRATES.map((name) => [name, albumsByGenre.get(name) ?? []])));
}

function groupByArtist(albums: Album[]): Crate[] {
	const albumCounts = new Map<string, number>();
	for (const { artist } of albums) {
		albumCounts.set(artist, (albumCounts.get(artist) ?? 0) + 1);
	}
	const crateName = ({ artist, filingName }: Album) => {
		if (artist === VARIOUS || (albumCounts.get(artist) ?? 0) >= ALBUMS_FOR_OWN_CRATE) return artist;
		const [initial] = filingName.normalize('NFKD').toUpperCase();
		return /[A-Z]/.test(initial) ? initial : '0-9';
	};
	const crates = toCrates(Map.groupBy(albums.toSorted(byArtist), crateName));
	const cratePlace = ({ name, albums }: Crate) =>
		name === albums[0].artist ? albums[0].filingName : name;
	return crates.sort(
		(a, b) =>
			Number(a.name === VARIOUS) - Number(b.name === VARIOUS) ||
			compareNames(cratePlace(a), cratePlace(b))
	);
}

function groupByDecade(albums: Album[]): Crate[] {
	return toCrates(Map.groupBy(albums.toSorted(byYear), decadeOf));
}

const GROUPERS: Record<Grouping, (albums: Album[]) => Crate[]> = {
	genre: groupByGenre,
	artist: groupByArtist,
	decade: groupByDecade
};

const toSearchable = (text: string) =>
	text
		.normalize('NFKD')
		.toLowerCase()
		.replaceAll('&', ' and ')
		.replace(/[^\p{L}\p{N}\s]/gu, '')
		.replace(/\s+/g, ' ')
		.trim();

const withoutSpaces = (text: string) => text.replaceAll(' ', '');

const decadeOf = ({ originalYear }: Album) =>
	originalYear ? `${Math.floor(originalYear / 10)}0s` : 'Year unknown';

function matchesSearch(album: Album, search: string): boolean {
	const text = toSearchable(
		[
			album.artist,
			album.title,
			album.originalYear,
			decadeOf(album),
			album.genreCrate,
			...album.styles
		].join(' ')
	);
	return (
		search.split(' ').every((word) => text.includes(word)) ||
		withoutSpaces(text).includes(withoutSpaces(search))
	);
}

const matches = (album: Album, { format, hasNote, search }: Address) =>
	(!format || album.copy.format === format) &&
	(!hasNote || album.copy.note) &&
	matchesSearch(album, toSearchable(search));

export type Counts = { albums: number; artists: number };

export function countShown(crates: Crate[]): Counts {
	const albums = crates.flatMap((crate) => crate.albums);
	const artists = new Set(albums.map(({ artist }) => artist));
	artists.delete(VARIOUS);
	return { albums: albums.length, artists: artists.size };
}

export function findCrates(albums: Album[], address: Address): Crate[] {
	return GROUPERS[address.grouping](albums)
		.map((crate) => ({
			...crate,
			albums: crate.albums.filter((album) => matches(album, address))
		}))
		.filter((crate) => crate.albums.length > 0);
}

const toResultsCrate = (crates: Crate[]): Crate => ({
	id: 'results',
	name: 'Search Results',
	albums: crates.flatMap((crate) => crate.albums)
});

export function findOpenCrate(crates: Crate[], { crateId, search }: Address): Crate | null {
	if (toSearchable(search)) return toResultsCrate(crates);
	return crates.find((crate) => crate.id === crateId) ?? null;
}
