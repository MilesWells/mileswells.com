import { readFile, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import {
	GENRE_CRATES,
	type Album,
	type Copy,
	type Format,
	type GenreCrate,
	type Track,
	type Tracklists
} from '../../src/lib/music/collection.ts';
import { compareBestCopyFirst } from './best-copy.ts';
import { CACHE_DIR_OUTSIDE_REPO, requestCount } from './cached-fetch.ts';
import {
	ARTISTS_BY_CRATE,
	FEATURED_ALBUM_ID_BY_CRATE,
	FILING_NAMES_OF_PEOPLE,
	NOTES_BY_RELEASE_ID,
	ORIGINAL_YEARS_BY_RELEASE_ID,
	PRESSING_YEAR_ESTIMATES_BY_RELEASE_ID,
	PRESSING_YEARS_BY_RELEASE_ID,
	TITLES_BY_ARTIST_AND_DISCOGS_TITLE,
	TRACK_TITLES_BY_RELEASE_ID_AND_POSITION
} from './curation.ts';
import {
	fetchMaster,
	fetchMasterIdsByReleaseId,
	fetchRelease,
	type MasterOrRelease
} from './discogs.ts';

const ExportRow = z.object({
	Artist: z.string(),
	Title: z.string(),
	Label: z.string(),
	Format: z.string(),
	Released: z.string(),
	release_id: z.string()
});
type ExportRow = z.infer<typeof ExportRow>;

function parseCsv(csv: string): ExportRow[] {
	const [header, ...rows] = csv
		.replace(/^\uFEFF/, '')
		.trimEnd()
		.split(/\r?\n/)
		.map((line) =>
			[...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
				([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain
			)
		);
	return rows.map((row) => {
		if (row.length !== header.length) throw new Error(`Cannot read this CSV row: ${row.join()}`);
		return ExportRow.parse(Object.fromEntries(header.map((name, i) => [name, row[i]])));
	});
}

function toFormat(formatDetails: string): Format {
	const [medium] = formatDetails.split(',');
	if (medium.includes('CD')) return 'cd';
	if (/LP|"/.test(medium)) return 'vinyl';
	throw new Error(`Unknown format: ${formatDetails}`);
}

function toCopy(row: ExportRow): Copy {
	const releaseId = Number(row.release_id);
	return {
		releaseId,
		format: toFormat(row.Format),
		formatDetails: row.Format,
		label: row.Label.split(',')[0],
		pressingYear: PRESSING_YEARS_BY_RELEASE_ID[releaseId] ?? (Number(row.Released) || null),
		pressingYearEstimate: PRESSING_YEAR_ESTIMATES_BY_RELEASE_ID[releaseId],
		note: NOTES_BY_RELEASE_ID[releaseId]
	};
}

const withoutDiscogsNumber = (artist: string) => artist.replace(/ \(\d+\)$/, '');

const toFilingName = (artist: string) =>
	FILING_NAMES_OF_PEOPLE[artist] ?? artist.replace(/^The /, '');

const toFirstCreditedArtist = ({ artists: [firstCredited] }: MasterOrRelease) =>
	withoutDiscogsNumber(firstCredited.name);

function toTitleOfOwnedEdition(artist: string, row: ExportRow): string {
	const [title] = row.Title.replace(/\s+/g, ' ').trim().split(' = ');
	return TITLES_BY_ARTIST_AND_DISCOGS_TITLE[`${artist}: ${title}`] ?? title;
}

const withoutTranslation = (title: string) => title.split(' = ')[0];

const toTracks = ({ tracklist }: MasterOrRelease): Track[] =>
	tracklist
		.filter(({ type_ }) => type_ !== 'heading')
		.map(({ position, title, duration, sub_tracks }) => ({
			position: (position || (sub_tracks?.[0].position ?? '')).trim(),
			title: withoutTranslation(title.replace(/\s+/g, ' ').trim()),
			duration
		}));

function withCorrectedTitles(tracks: Track[], releaseId: number): Track[] {
	const corrections = TRACK_TITLES_BY_RELEASE_ID_AND_POSITION[releaseId] ?? {};
	return tracks.map((track) => ({ ...track, title: corrections[track.position] ?? track.title }));
}

const toSeconds = (duration: string) =>
	duration.split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0);

const toTitleKey = (title: string) =>
	title
		.normalize('NFKD')
		.toLowerCase()
		.replace(/&/g, 'and')
		.replace(/[^\p{L}\p{N}]/gu, '');

function toDurationByUniqueTitle(tracks: Track[]): Map<string, string> {
	const tracksByTitle = Map.groupBy(tracks, ({ title }) => toTitleKey(title));
	return new Map(
		[...tracksByTitle]
			.filter(([, sameTitle]) => sameTitle.length === 1)
			.map(([titleKey, [{ duration }]]) => [titleKey, duration])
	);
}

const MAX_SECONDS_APART_FOR_THE_SAME_RECORDING = 15;

function withMissingDurationsFrom(work: MasterOrRelease, pressingTracks: Track[]): Track[] {
	const pressingDurations = toDurationByUniqueTitle(pressingTracks);
	const workDurations = toDurationByUniqueTitle(toTracks(work));
	const hasSameRecordings = [...pressingDurations].every(([titleKey, duration]) => {
		const workDuration = workDurations.get(titleKey);
		if (!duration || !workDuration) return true;
		const secondsApart = Math.abs(toSeconds(duration) - toSeconds(workDuration));
		return secondsApart <= MAX_SECONDS_APART_FOR_THE_SAME_RECORDING;
	});
	if (!hasSameRecordings) return pressingTracks;
	return pressingTracks.map((track) => {
		const titleKey = toTitleKey(track.title);
		if (track.duration || !pressingDurations.has(titleKey)) return track;
		return { ...track, duration: workDurations.get(titleKey) ?? '' };
	});
}

async function fetchTracksOfPressing(releaseId: number, work: MasterOrRelease): Promise<Track[]> {
	const pressingTracks = toTracks(await fetchRelease(releaseId));
	return withMissingDurationsFrom(work, withCorrectedTitles(pressingTracks, releaseId));
}

const toId = (artist: string, title: string) =>
	`${artist} ${title}`
		.normalize('NFKD')
		.replace(/[\u0300-\u036f'’]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

const crateByName = new Map<string, GenreCrate>();
for (const crate of GENRE_CRATES) {
	for (const name of ARTISTS_BY_CRATE[crate]) {
		if (crateByName.has(name)) throw new Error(`${name} is in two crates in curation.ts`);
		crateByName.set(name, crate);
	}
}

const rows = parseCsv(await readFile('discogs-export.csv', 'utf8'));
const masterIds = await fetchMasterIdsByReleaseId();

const rowsByWork = Map.groupBy(rows, (row) => {
	const masterId = masterIds.get(Number(row.release_id));
	if (masterId === undefined) {
		throw new Error(
			`${row.Artist}: ${row.Title} is in the CSV but not in the saved collection list. Delete ${CACHE_DIR_OUTSIDE_REPO}/discogs/collection to list it again.`
		);
	}
	return masterId ? `master ${masterId}` : `release ${row.release_id}`;
});

function fetchWork(workKey: string): Promise<MasterOrRelease> {
	const [kind, discogsId] = workKey.split(' ');
	return (kind === 'master' ? fetchMaster : fetchRelease)(Number(discogsId));
}

const CURATION_BY_RELEASE_ID: Record<string, Record<number, unknown>> = {
	note: NOTES_BY_RELEASE_ID,
	'original year': ORIGINAL_YEARS_BY_RELEASE_ID,
	'pressing year': PRESSING_YEARS_BY_RELEASE_ID,
	'pressing year estimate': PRESSING_YEAR_ESTIMATES_BY_RELEASE_ID,
	'set of track titles': TRACK_TITLES_BY_RELEASE_ID_AND_POSITION
};

function findUnusedCuration(usedNames: Set<string>): string[] {
	const releaseIds = new Set(rows.map((row) => row.release_id));
	return [
		...[...crateByName.keys()]
			.filter((name) => !usedNames.has(name))
			.map((name) => `${name} is in curation.ts but not in the CSV`),
		...Object.keys(FILING_NAMES_OF_PEOPLE)
			.filter((name) => !usedNames.has(name))
			.map((name) => `The filing name of ${name} has no album in the CSV`),
		...Object.entries(CURATION_BY_RELEASE_ID).flatMap(([subject, curation]) =>
			Object.keys(curation)
				.filter((releaseId) => !releaseIds.has(releaseId))
				.map((releaseId) => `The ${subject} for ${releaseId} has no copy in the CSV`)
		)
	];
}

const albums: Album[] = [];
const tracklists: Tracklists = {};
const problems: string[] = [];
const usedNames = new Set<string>();

for (const [workKey, rowsOfWork] of rowsByWork) {
	const [{ row, copy }] = rowsOfWork
		.map((row) => ({ row, copy: toCopy(row) }))
		.toSorted((a, b) => compareBestCopyFirst(a.copy, b.copy));
	const work = await fetchWork(workKey);
	const artist = toFirstCreditedArtist(work);
	const title = toTitleOfOwnedEdition(artist, row);
	const id = toId(artist, title);
	const crateName = artist === 'Various' ? `Various: ${title}` : artist;
	const genreCrate = crateByName.get(crateName);
	usedNames.add(crateName);
	if (!genreCrate) {
		problems.push(`${crateName} has no crate in curation.ts`);
		continue;
	}
	if (tracklists[id]) problems.push(`Two albums share the id ${id}`);
	albums.push({
		id,
		artist,
		filingName: toFilingName(artist),
		title,
		originalYear: ORIGINAL_YEARS_BY_RELEASE_ID[copy.releaseId] ?? (work.year || null),
		styles: work.styles ?? [],
		genreCrate,
		...(FEATURED_ALBUM_ID_BY_CRATE[genreCrate] === id && { isFeatured: true }),
		copy
	});
	tracklists[id] = await fetchTracksOfPressing(copy.releaseId, work);
	if (tracklists[id].length === 0) problems.push(`${id} has no tracklist`);
}

problems.push(...findUnusedCuration(usedNames));
for (const crate of GENRE_CRATES) {
	const hasFeaturedAlbum = albums.some((album) => album.isFeatured && album.genreCrate === crate);
	if (!hasFeaturedAlbum) {
		problems.push(`${FEATURED_ALBUM_ID_BY_CRATE[crate]} is featured in ${crate} but not in it`);
	}
}
if (problems.length > 0) {
	console.error(problems.join('\n'));
	process.exit(1);
}

albums.sort((a, b) => a.id.localeCompare(b.id, 'en'));

const oneAlbumPerLine = (lines: string[]) => `\n${lines.join(',\n')}\n`;

const albumLines = albums.map((album) => JSON.stringify(album));
const tracklistLines = albums.map(
	({ id }) => `${JSON.stringify(id)}:${JSON.stringify(tracklists[id])}`
);
await writeFile('src/lib/music/albums.json', `[${oneAlbumPerLine(albumLines)}]\n`);
await writeFile('src/lib/music/tracklists.json', `{${oneAlbumPerLine(tracklistLines)}}\n`);

console.log(`${albums.length} albums from ${rows.length} copies, ${requestCount} requests sent`);
