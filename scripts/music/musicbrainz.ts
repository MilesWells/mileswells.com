import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Album } from '../../src/lib/music/collection.ts';
import { CACHE_DIR_OUTSIDE_REPO, sendRequest } from './cached-fetch.ts';

export type Entity = `${'release' | 'release-group'}/${string}`;

type UrlReply = {
	urls?: {
		resource: string;
		relations: { release_group?: { id: string }; release?: { id: string } }[];
	}[];
};

type SearchReply = {
	'release-groups': {
		id: string;
		title: string;
		'artist-credit': { name: string; artist: { name: string } }[];
	}[];
};

const ALLOWED_REQUESTS_PER_SECOND = 1;
const MIN_GAP_MS = (1.5 * 1000) / ALLOWED_REQUESTS_PER_SECOND;
const REPLY_WHEN_NOTHING_IS_FOUND = '{}';
const URLS_PER_REQUEST = 100;
const ALBUMS_PER_SEARCH = 10;

async function lookUpUnsaved<Key extends string>(
	cacheName: string,
	keys: Key[],
	batchSize: number,
	ask: (batch: Key[]) => Promise<Map<Key, Entity[]>>
): Promise<Record<Key, Entity[]>> {
	const file = join(CACHE_DIR_OUTSIDE_REPO, 'musicbrainz', cacheName);
	const saved = JSON.parse(await readFile(file, 'utf8').catch(() => '{}'));
	const unknown = keys.filter((key) => !(key in saved));
	for (let i = 0; i < unknown.length; i += batchSize) {
		const batch = unknown.slice(i, i + batchSize);
		const found = await ask(batch);
		for (const key of batch) saved[key] = found.get(key) ?? [];
		await writeFile(file, JSON.stringify(saved, null, '\t'));
	}
	return saved;
}

async function musicbrainz<Reply>(path: string, params: [string, string][]): Promise<Reply> {
	const query = new URLSearchParams([...params, ['fmt', 'json']]);
	const reply = await sendRequest({
		url: () => `https://musicbrainz.org/ws/2/${path}?${query}`,
		minGapMs: MIN_GAP_MS
	});
	return JSON.parse(reply?.toString() ?? REPLY_WHEN_NOTHING_IS_FOUND) as Reply;
}

export const findByDiscogsUrl = (discogsUrls: string[]) =>
	lookUpUnsaved('by-discogs-url.json', discogsUrls, URLS_PER_REQUEST, async (batch) => {
		const { urls = [] } = await musicbrainz<UrlReply>('url', [
			...batch.map((url): [string, string] => ['resource', url]),
			['inc', 'release-group-rels release-rels']
		]);
		return new Map(
			urls.map(({ resource, relations }) => [
				resource,
				relations.flatMap(({ release_group, release }): Entity[] => {
					if (release_group) return [`release-group/${release_group.id}`];
					return release ? [`release/${release.id}`] : [];
				})
			])
		);
	});

const quote = (text: string) => `"${text.replace(/[\\"]/g, '\\$&')}"`;

const simplify = (text: string) =>
	text
		.normalize('NFKD')
		.toLowerCase()
		.replace(/&/g, 'and')
		.replace(/[^\p{L}\p{N}]/gu, '');

export async function findByArtistAndTitle(albums: Album[]) {
	const albumById = new Map(albums.map((album) => [album.id, album]));
	return lookUpUnsaved('by-name.json', [...albumById.keys()], ALBUMS_PER_SEARCH, async (batch) => {
		const wanted = batch.map((id) => albumById.get(id)!);
		const query = wanted
			.map(({ artist, title }) => `(artist:${quote(artist)} AND releasegroup:${quote(title)})`)
			.join(' OR ');
		const { 'release-groups': groups = [] } = await musicbrainz<SearchReply>('release-group', [
			['query', query],
			['limit', '100']
		]);
		return new Map(
			wanted.map(({ id, artist, title }) => [
				id,
				groups
					.filter(
						(group) =>
							simplify(group.title) === simplify(title) &&
							group['artist-credit'].some((credit) =>
								[credit.name, credit.artist.name].map(simplify).includes(simplify(artist))
							)
					)
					.map((group): Entity => `release-group/${group.id}`)
			])
		);
	});
}
