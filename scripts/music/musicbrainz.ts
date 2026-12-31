import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import type { Album } from '../../src/lib/music/collection.ts';
import { CACHE_DIR_OUTSIDE_REPO, sendRequest } from './cached-fetch.ts';

const Entity = z.templateLiteral([z.enum(['release', 'release-group']), '/', z.string()]);
export type Entity = z.infer<typeof Entity>;

const SavedEntities = z.record(z.string(), z.array(Entity));
type SavedEntities = z.infer<typeof SavedEntities>;

const UrlReply = z.object({
	urls: z
		.array(
			z.object({
				resource: z.string(),
				relations: z.array(
					z.object({
						release_group: z.object({ id: z.string() }).nullish(),
						release: z.object({ id: z.string() }).nullish()
					})
				)
			})
		)
		.default([])
});

const SearchReply = z.object({
	'release-groups': z
		.array(
			z.object({
				id: z.string(),
				title: z.string(),
				'artist-credit': z.array(
					z.object({ name: z.string(), artist: z.object({ name: z.string() }) })
				)
			})
		)
		.default([])
});

const ALLOWED_REQUESTS_PER_SECOND = 1;
const MIN_GAP_MS = (1.5 * 1000) / ALLOWED_REQUESTS_PER_SECOND;
const REPLY_WHEN_NOTHING_IS_FOUND = '{}';
const URLS_PER_REQUEST = 100;
const ALBUMS_PER_SEARCH = 10;

async function lookUpUnsaved(
	cacheName: string,
	keys: string[],
	batchSize: number,
	ask: (batch: string[]) => Promise<Map<string, Entity[]>>
): Promise<SavedEntities> {
	const file = join(CACHE_DIR_OUTSIDE_REPO, 'musicbrainz', cacheName);
	const saved = SavedEntities.parse(JSON.parse(await readFile(file, 'utf8').catch(() => '{}')));
	const unknown = keys.filter((key) => !(key in saved));
	for (let i = 0; i < unknown.length; i += batchSize) {
		const batch = unknown.slice(i, i + batchSize);
		const found = await ask(batch);
		for (const key of batch) saved[key] = found.get(key) ?? [];
		await writeFile(file, JSON.stringify(saved, null, '\t'));
	}
	return saved;
}

async function musicbrainz<Reply>(
	replySchema: z.ZodType<Reply>,
	path: string,
	params: [string, string][]
): Promise<Reply> {
	const query = new URLSearchParams([...params, ['fmt', 'json']]);
	const reply = await sendRequest({
		url: () => `https://musicbrainz.org/ws/2/${path}?${query}`,
		minGapMs: MIN_GAP_MS
	});
	return replySchema.parse(JSON.parse(reply?.toString() ?? REPLY_WHEN_NOTHING_IS_FOUND));
}

export const findByDiscogsUrl = (discogsUrls: string[]) =>
	lookUpUnsaved('by-discogs-url.json', discogsUrls, URLS_PER_REQUEST, async (batch) => {
		const { urls } = await musicbrainz(UrlReply, 'url', [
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
		const { 'release-groups': groups } = await musicbrainz(SearchReply, 'release-group', [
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
