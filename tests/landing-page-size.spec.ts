import { gzipSync } from 'node:zlib';
import { expect, test } from './fixtures.ts';

const RECORDED_GZIP_BYTES: Record<string, number> = {
	document: 5211,
	stylesheet: 4639,
	script: 34329,
	font: 70570,
	image: 8513,
	other: 434
};

// Each build gets a new version number and file names, which moves the gzip size by a few bytes.
const BUILD_NOISE_BYTES = 40;

test('loads no more than the recorded size', async ({ page }, testInfo) => {
	test.skip(testInfo.project.name === 'phone', 'the phone loads the same files');

	const loads: Promise<{ type: string; bytes: number }>[] = [];
	page.on('response', (response) => {
		loads.push(
			response.body().then((body) => ({
				type: response.request().resourceType(),
				bytes: gzipSync(body).length
			}))
		);
	});
	await page.goto('/', { waitUntil: 'networkidle' });

	const loaded: Record<string, number> = {};
	for (const { type, bytes } of await Promise.all(loads))
		loaded[type] = (loaded[type] ?? 0) + bytes;

	const grown = Object.entries(loaded)
		.filter(([type, bytes]) => bytes > (RECORDED_GZIP_BYTES[type] ?? 0) + BUILD_NOISE_BYTES)
		.map(([type, bytes]) => `${type}: ${RECORDED_GZIP_BYTES[type] ?? 0} -> ${bytes}`);
	expect(grown, 'gzip bytes that the landing page loads').toEqual([]);
	expect(Object.keys(loaded).sort()).toEqual(Object.keys(RECORDED_GZIP_BYTES).sort());
});
