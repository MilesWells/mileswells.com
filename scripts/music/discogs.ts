import { z } from 'zod';
import { cachedFetch } from './cached-fetch.ts';

const DiscogsTrack = z.object({
	type_: z.enum(['track', 'index', 'heading']),
	position: z.string(),
	title: z.string(),
	duration: z.string(),
	get sub_tracks() {
		return z.array(DiscogsTrack).optional();
	}
});

const MasterOrRelease = z.object({
	year: z.number(),
	artists: z.array(z.object({ name: z.string() })),
	styles: z.array(z.string()).optional(),
	tracklist: z.array(DiscogsTrack)
});
export type MasterOrRelease = z.infer<typeof MasterOrRelease>;

const CollectionPage = z.object({
	pagination: z.object({ pages: z.number() }),
	releases: z.array(
		z.object({ basic_information: z.object({ id: z.number(), master_id: z.number() }) })
	)
});

const UNCATEGORIZED_FOLDER_ID = 1;

const ALLOWED_REQUESTS_PER_MINUTE = 60;
const MIN_GAP_MS = (1.2 * 60_000) / ALLOWED_REQUESTS_PER_MINUTE;

function env(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`Set ${name} in .env. See .env.example.`);
	return value;
}

async function discogs<Reply>(
	replySchema: z.ZodType<Reply>,
	cachePath: string,
	path: () => string
): Promise<Reply> {
	const reply = await cachedFetch(cachePath, {
		url: () => `https://api.discogs.com/${path()}`,
		minGapMs: MIN_GAP_MS,
		headers: () => ({ Authorization: `Discogs token=${env('DISCOGS_PAT')}` })
	});
	if (!reply) throw new Error(`Discogs has no ${cachePath}`);
	return replySchema.parse(JSON.parse(reply.toString()));
}

export async function fetchMasterIdsByReleaseId(): Promise<Map<number, number | null>> {
	const masterIds = new Map<number, number | null>();
	for (let page = 1, pages = 1; page <= pages; page++) {
		const reply = await discogs(
			CollectionPage,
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
	discogs(MasterOrRelease, `discogs/masters/${masterId}.json`, () => `masters/${masterId}`);

export const fetchRelease = (releaseId: number) =>
	discogs(MasterOrRelease, `discogs/releases/${releaseId}.json`, () => `releases/${releaseId}`);
