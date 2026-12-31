import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export const CACHE_DIR_OUTSIDE_REPO =
	process.env.MUSIC_CACHE_DIR ?? join(homedir(), '.cache', 'mileswells-music');

const USER_AGENT = 'sweet-tunes-record-collection/1.0';
const MAX_ATTEMPTS = 5;
const SAVED_NOT_FOUND = Buffer.alloc(0);

export let requestCount = 0;

type OnlyWhenNotSaved<Value> = () => Value;

type Request = {
	url: OnlyWhenNotSaved<string>;
	minGapMs: number;
	headers?: OnlyWhenNotSaved<Record<string, string>>;
	savesNotFound?: boolean;
};

let lastRequestAt = 0;

export async function sendRequest({ url, minGapMs, headers }: Request): Promise<Buffer | null> {
	for (let attempt = 1; ; attempt++) {
		await sleep(Math.max(0, lastRequestAt + minGapMs * attempt - Date.now()));
		requestCount++;
		const response = await fetch(url(), {
			headers: { 'User-Agent': USER_AGENT, ...headers?.() }
		});
		lastRequestAt = Date.now();
		if (response.ok) return Buffer.from(await response.arrayBuffer());
		if (response.status === 404) return null;
		const isBusy = response.status === 429 || response.status >= 500;
		if (!isBusy || attempt === MAX_ATTEMPTS) {
			throw new Error(`${new URL(url()).host} answered ${response.status}`);
		}
		const retryAfterSeconds = Number(response.headers.get('Retry-After')) || 5 * attempt;
		await sleep(retryAfterSeconds * 1000);
	}
}

async function writeInOneStep(file: string, contents: Buffer): Promise<void> {
	await mkdir(dirname(file), { recursive: true });
	await writeFile(`${file}.part`, contents);
	await rename(`${file}.part`, file);
}

const isFileMissing = (error: unknown) =>
	error instanceof Error && 'code' in error && error.code === 'ENOENT';

export async function cachedFetch(cachePath: string, request: Request): Promise<Buffer | null> {
	const file = join(CACHE_DIR_OUTSIDE_REPO, cachePath);
	try {
		const saved = await readFile(file);
		return saved.equals(SAVED_NOT_FOUND) ? null : saved;
	} catch (error) {
		if (!isFileMissing(error)) throw error;
	}
	const reply = await sendRequest(request);
	if (reply || request.savesNotFound) await writeInOneStep(file, reply ?? SAVED_NOT_FOUND);
	return reply;
}
