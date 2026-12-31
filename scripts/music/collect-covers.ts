import { execFile } from 'node:child_process';
import { access, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { Album } from '../../src/lib/music/collection.ts';
import { CACHE_DIR_OUTSIDE_REPO, cachedFetch, requestCount } from './cached-fetch.ts';
import { fetchMasterIdsByReleaseId } from './discogs.ts';
import { findByDiscogsUrl, findByArtistAndTitle, type Entity } from './musicbrainz.ts';

const COVER_DIR = 'static/music/covers';
const GIT_IGNORED_PHOTO_DIR = 'cover-photos';
const LARGEST_WIDTH = 1200;
const WIDTHS = [96, 250, 500, LARGEST_WIDTH];
const MIN_GAP_MS = 300;

const exists = (file: string) =>
	access(file).then(
		() => true,
		() => false
	);

const run = promisify(execFile);

const coverFile = (albumId: string, width: number) => join(COVER_DIR, `${albumId}-${width}.webp`);

async function writeCovers(albumId: string, source: string, widths: number[]): Promise<void> {
	for (const width of widths) {
		const cover = coverFile(albumId, width);
		const side = width === LARGEST_WIDTH ? `'min(iw,${width})'` : width;
		const square = `crop='min(iw,ih)':'min(iw,ih)',scale=${side}:${side}:flags=lanczos`;
		await run('ffmpeg', ['-v', 'error', '-y', '-i', source, '-vf', square, '-q:v', '78', cover]);
	}
}

async function findMissingWidths(albumId: string): Promise<number[]> {
	const isFound = await Promise.all(WIDTHS.map((width) => exists(coverFile(albumId, width))));
	return WIDTHS.filter((_, i) => !isFound[i]);
}

async function downloadFirstFrontCover(entities: Entity[]): Promise<string | null> {
	for (const entity of entities) {
		const cachePath = `covers-${LARGEST_WIDTH}/${entity}.jpg`;
		const cover = await cachedFetch(cachePath, {
			url: () => `https://coverartarchive.org/${entity}/front-${LARGEST_WIDTH}`,
			minGapMs: MIN_GAP_MS,
			savesNotFound: true
		});
		if (cover) return join(CACHE_DIR_OUTSIDE_REPO, cachePath);
	}
	return null;
}

const albums: Album[] = JSON.parse(await readFile('src/lib/music/albums.json', 'utf8'));
const masterIds = await fetchMasterIdsByReleaseId();

const masterUrl = ({ copies }: Album) => {
	const masterId = masterIds.get(copies[0].releaseId);
	return masterId ? [`https://www.discogs.com/master/${masterId}`] : [];
};
const releaseUrls = ({ copies }: Album) =>
	copies.map(({ releaseId }) => `https://www.discogs.com/release/${releaseId}`);

await mkdir(COVER_DIR, { recursive: true });
let uncovered: Album[] = [];

for (const album of albums) {
	const photo = join(GIT_IGNORED_PHOTO_DIR, `${album.id}.jpg`);
	if (await exists(photo)) await writeCovers(album.id, photo, WIDTHS);
	else if ((await findMissingWidths(album.id)).length > 0) uncovered.push(album);
}

type FindEntities = (album: Album) => Entity[];

async function searchByMaster(): Promise<FindEntities> {
	const found = await findByDiscogsUrl(uncovered.flatMap(masterUrl));
	return (album: Album) => masterUrl(album).flatMap((url) => found[url]);
}

async function searchByRelease(): Promise<FindEntities> {
	const found = await findByDiscogsUrl(uncovered.flatMap(releaseUrls));
	return (album: Album) => releaseUrls(album).flatMap((url) => found[url]);
}

async function searchByArtistAndTitle(): Promise<FindEntities> {
	const found = await findByArtistAndTitle(uncovered);
	return (album: Album) => found[album.id];
}

for (const search of [searchByMaster, searchByRelease, searchByArtistAndTitle]) {
	const findEntities = await search();
	const stillUncovered: Album[] = [];
	for (const album of uncovered) {
		const source = await downloadFirstFrontCover(findEntities(album));
		if (source) await writeCovers(album.id, source, await findMissingWidths(album.id));
		else stillUncovered.push(album);
	}
	uncovered = stillUncovered;
	console.log(`${albums.length - uncovered.length} of ${albums.length} albums have a cover`);
}

const missingIds = uncovered.map(({ id }) => id);
const albumIds = new Set(albums.map(({ id }) => id));
for (const file of await readdir(COVER_DIR)) {
	if (!albumIds.has(file.replace(/-\d+\.webp$/, ''))) await rm(join(COVER_DIR, file));
}

await writeFile('src/lib/music/missing-covers.json', `${JSON.stringify(missingIds, null, '\t')}\n`);
console.log(`${missingIds.length} missing, ${requestCount} requests sent`);
