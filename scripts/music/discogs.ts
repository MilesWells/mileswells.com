import { cachedFetch } from './cached-fetch.ts';

type DiscogsTrack = {
	type_: 'track' | 'index' | 'heading';
	position: string;
	title: string;
	duration: string;
	sub_tracks?: DiscogsTrack[];
};

export type MasterOrRelease = {
	year: number;
	artists: { name: string }[];
	styles?: string[];
	tracklist: DiscogsTrack[];
};

type CollectionPage = {
	pagination: { pages: number };
	releases: { basic_information: { id: number; master_id: number } }[];
};

const UNCATEGORIZED_FOLDER_ID = 1;

const ALLOWED_REQUESTS_PER_MINUTE = 60;
const MIN_GAP_MS = (1.2 * 60_000) / ALLOWED_REQUESTS_PER_MINUTE;

function env(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`Set ${name} in .env. See .env.example.`);
	return value;
}

async function discogs<Reply>(cachePath: string, path: () => string): Promise<Reply> {
	const reply = await cachedFetch(cachePath, {
		url: () => `https://api.discogs.com/${path()}`,
		minGapMs: MIN_GAP_MS,
		headers: () => ({ Authorization: `Discogs token=${env('DISCOGS_PAT')}` })
	});
	if (!reply) throw new Error(`Discogs has no ${cachePath}`);
	return JSON.parse(reply.toString()) as Reply;
}

export async function fetchMasterIdsByReleaseId(): Promise<Map<number, number | null>> {
	const masterIds = new Map<number, number | null>();
	for (let page = 1, pages = 1; page <= pages; page++) {
		const reply = await discogs<CollectionPage>(
			`discogs/collection/${page}.json`,
			() =>
				`users/${env('DISCOGS_USERNAME')}/collection/folders/${UNCATEGORIZED_FOLDER_ID}/releases?per_page=100&page=${page}`
		);
		pages = reply.pagination.pages;
		for (const { basic_information: release } of reply.releases) {
			masterIds.set(release.id, release.master_id || null);
		}
	}
	return masterIds;
}

export const fetchMaster = (masterId: number) =>
	discogs<MasterOrRelease>(`discogs/masters/${masterId}.json`, () => `masters/${masterId}`);

export const fetchRelease = (releaseId: number) =>
	discogs<MasterOrRelease>(`discogs/releases/${releaseId}.json`, () => `releases/${releaseId}`);
