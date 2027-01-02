import { GENRE_CRATES, type Album, type Format } from './collection.ts';

export const GROUPINGS = ['genre', 'artist', 'decade'] as const;
export type Grouping = (typeof GROUPINGS)[number];

export type Layout = 'bin' | 'grid';

export type Tab = { name: string; start: number; count: number };

export type Crate = {
	id: string;
	name: string;
	albums: Album[];
	tabs: Tab[];
	featuredAlbumId: string | null;
};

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
const YEAR_UNKNOWN = 'Year unknown';
const FEATURED = 'Featured';
const ALBUMS_FOR_OWN_CRATE = 5;
const ALBUMS_FOR_OWN_TAB = 3;

const compareNames = (a: string, b: string) => a.localeCompare(b, 'en');

const withoutThe = (title: string) => title.replace(/^The /, '');

const compareYearsUnknownLast = (a: Album, b: Album) =>
	(a.originalYear ?? Infinity) - (b.originalYear ?? Infinity) || 0;

const byArtist = (a: Album, b: Album) =>
	compareNames(a.filingName, b.filingName) ||
	compareYearsUnknownLast(a, b) ||
	compareNames(withoutThe(a.title), withoutThe(b.title));

const byYear = (a: Album, b: Album) => compareYearsUnknownLast(a, b) || byArtist(a, b);

type AlbumsByName = Map<string, Album[]>;

function toLetter(filingName: string) {
	const [initial] = filingName.normalize('NFKD').toUpperCase();
	return /[A-Z]/.test(initial) ? initial : '0-9';
}

function groupByArtistOrLetter(albums: Album[], albumsForOwnPlace: number): AlbumsByName {
	const albumCounts = new Map<string, number>();
	for (const { artist } of albums) {
		albumCounts.set(artist, (albumCounts.get(artist) ?? 0) + 1);
	}
	const hasOwnPlace = (artist: string) =>
		artist === VARIOUS || (albumCounts.get(artist) ?? 0) >= albumsForOwnPlace;
	const albumsByName = Map.groupBy(albums.toSorted(byArtist), ({ artist, filingName }) =>
		hasOwnPlace(artist) ? artist : toLetter(filingName)
	);
	const filingPlace = (name: string, [{ artist, filingName }]: Album[]) =>
		name === artist ? filingName : name;
	return new Map(
		[...albumsByName].sort(
			([a, albumsOfA], [b, albumsOfB]) =>
				Number(a === VARIOUS) - Number(b === VARIOUS) ||
				compareNames(filingPlace(a, albumsOfA), filingPlace(b, albumsOfB))
		)
	);
}

function groupByGenre(albums: Album[]): AlbumsByName {
	const albumsByGenre = Map.groupBy(albums, (album) => album.genreCrate);
	return new Map(GENRE_CRATES.map((name) => [name, albumsByGenre.get(name) ?? []]));
}

const groupByDecade = (albums: Album[]): AlbumsByName =>
	Map.groupBy(albums.toSorted(byYear), decadeOf);

const groupIntoCrates: Record<Grouping, (albums: Album[]) => AlbumsByName> = {
	genre: groupByGenre,
	artist: (albums) => groupByArtistOrLetter(albums, ALBUMS_FOR_OWN_CRATE),
	decade: groupByDecade
};

const groupBehindLetterTabs = (albums: Album[]) =>
	groupByArtistOrLetter(albums, ALBUMS_FOR_OWN_TAB);

function groupBehindFeaturedAndLetterTabs(albums: Album[]): AlbumsByName {
	const [featured, others] = [true, false].map((isFeatured) =>
		albums.filter((album) => Boolean(album.isFeatured) === isFeatured)
	);
	const letterTabs = groupBehindLetterTabs(others);
	return featured.length > 0 ? new Map([[FEATURED, featured], ...letterTabs]) : letterTabs;
}

const groupBehindArtistTabs = (albums: Album[]): AlbumsByName =>
	Map.groupBy(albums.toSorted(byArtist), ({ artist }) => artist);

const groupBehindYearTabs = (albums: Album[]): AlbumsByName =>
	Map.groupBy(albums.toSorted(byYear), ({ originalYear }) => String(originalYear ?? YEAR_UNKNOWN));

const groupBehindCrateTabs = {
	genre: groupBehindFeaturedAndLetterTabs,
	artist: groupBehindArtistTabs,
	decade: groupBehindYearTabs
};

const groupBehindResultTabs = {
	genre: groupBehindLetterTabs,
	artist: groupBehindLetterTabs,
	decade: groupBehindYearTabs
};

function toCrate(name: string, albumsByTab: AlbumsByName): Crate {
	let start = 0;
	const tabs: Tab[] = [];
	for (const [tabName, { length: count }] of albumsByTab) {
		tabs.push({ name: tabName, start, count });
		start += count;
	}
	const id = name
		.normalize('NFKD')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-');
	return {
		id,
		name,
		albums: [...albumsByTab.values()].flat(),
		tabs,
		featuredAlbumId: albumsByTab.get(FEATURED)?.[0].id ?? null
	};
}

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
	originalYear ? `${Math.floor(originalYear / 10)}0s` : YEAR_UNKNOWN;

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
	return [...groupIntoCrates[address.grouping](albums)]
		.map(([name, albumsInCrate]) => ({
			name,
			matching: albumsInCrate.filter((album) => matches(album, address))
		}))
		.filter(({ matching }) => matching.length > 0)
		.map(({ name, matching }) => toCrate(name, groupBehindCrateTabs[address.grouping](matching)));
}

export function findOpenCrate(
	crates: Crate[],
	{ crateId, grouping, search }: Address
): Crate | null {
	if (toSearchable(search)) {
		const found = crates.flatMap((crate) => crate.albums);
		return { ...toCrate('Search Results', groupBehindResultTabs[grouping](found)), id: 'results' };
	}
	return crates.find((crate) => crate.id === crateId) ?? null;
}
