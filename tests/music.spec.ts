import type { Page } from '@playwright/test';
import { albums } from '../src/lib/music/albums.ts';
import {
	findCrates,
	findOpenCrate,
	GROUPINGS,
	parseAddress,
	START,
	toPath
} from '../src/lib/music/browse.ts';
import type { Copy } from '../src/lib/music/collection.ts';
import { toLabelLines } from '../src/lib/music/note.ts';
import tracklists from '../src/lib/music/tracklists.json' with { type: 'json' };
import { compareBestCopyFirst } from '../scripts/music/best-copy.ts';
import { expect, test } from './fixtures.ts';

const genreCrates = findCrates(albums, START);
const findGenreCrate = (crateId: string) => genreCrates.find(({ id }) => id === crateId)!;
const { albums: progAlbums, tabs: progTabs } = findGenreCrate('prog');
const [firstInProg, secondInProg] = progAlbums;
const [firstTrackInProg] = new Map(Object.entries(tracklists)).get(firstInProg.id)!;
const firstInProgLink = `${firstInProg.artist}, ${firstInProg.title}`;

const crateLinks = (page: Page) => page.getByRole('list', { name: 'Crates' }).getByRole('link');

test.describe('crates', () => {
	test.skip(({ viewport }) => viewport!.width < 640, 'no browser, so one project is enough');

	for (const grouping of GROUPINGS) {
		test(`hold every album once by ${grouping}`, () => {
			const crates = findCrates(albums, { ...START, grouping });
			const albumIds = crates.flatMap((crate) => crate.albums.map((album) => album.id));
			expect(albumIds.sort()).toEqual(albums.map((album) => album.id).sort());
			expect(new Set(crates.map((crate) => crate.id)).size).toBe(crates.length);
		});
	}

	test('file a large artist alone, a small one by letter, a person by last name, and Various last', () => {
		const crates = findCrates(albums, { ...START, grouping: 'artist' });
		const crateOf = (artist: string) =>
			crates.find((crate) => crate.albums.some((album) => album.artist === artist))?.name;
		expect(crateOf('The Beatles')).toBe('The Beatles');
		expect(crateOf('The Band')).toBe('B');
		expect(crateOf('10cc')).toBe('0-9');
		expect(crateOf('Billy Joel')).toBe('J');
		expect(crateOf('Steve Miller Band')).toBe('M');
		const crateNames = crates.map((crate) => crate.name);
		expect(crateNames.indexOf('Elton John')).toBe(crateNames.indexOf('J') + 1);
		expect(crates.at(-1)?.name).toBe('Various');
	});

	test('give an artist with three albums a tab, and the others one tab for each letter', () => {
		const results = findOpenCrate(genreCrates, { ...START, search: 'rock' })!;
		for (const { albums: albumsInCrate, tabs } of [...genreCrates, results]) {
			expect(new Set(tabs.map(({ name }) => name)).size).toBe(tabs.length);
			expect(tabs.reduce((sum, { count }) => sum + count, 0)).toBe(albumsInCrate.length);
			for (const { name, start, count } of tabs) {
				const artists = albumsInCrate.slice(start, start + count).map(({ artist }) => artist);
				if (['Featured', 'Various'].includes(name)) continue;
				if (artists.includes(name)) {
					expect(new Set(artists)).toEqual(new Set([name]));
					expect(count).toBeGreaterThanOrEqual(3);
				} else {
					expect(name).toMatch(/^([A-Z]|0-9)$/);
					const largest = Math.max(
						...Map.groupBy(artists, String)
							.values()
							.map((of) => of.length)
					);
					expect(largest).toBeLessThan(3);
				}
			}
		}
	});

	test('put the featured album first in a genre crate, unless a filter hides it', () => {
		const featured = albums.filter((album) => album.isFeatured).map(({ id }) => id);
		expect(genreCrates.map((crate) => crate.featuredAlbumId).sort()).toEqual(featured.sort());
		for (const crate of genreCrates) {
			expect(crate.albums[0].id).toBe(crate.featuredAlbumId);
			expect(crate.tabs[0]).toEqual({ name: 'Featured', start: 0, count: 1 });
		}
		const vinylOnly = findCrates(albums, { ...START, format: 'vinyl' });
		const cdOfMintJamsIsHidden = vinylOnly.find(({ id }) => id === 'jazz-fusion')!;
		expect(cdOfMintJamsIsHidden.featuredAlbumId).toBeNull();
		expect(cdOfMintJamsIsHidden.tabs[0].name).not.toBe('Featured');
		const withoutFeatured = [
			...findCrates(albums, { ...START, grouping: 'artist' }),
			...findCrates(albums, { ...START, grouping: 'decade' }),
			findOpenCrate(genreCrates, { ...START, search: 'rush' })!
		];
		expect(withoutFeatured.filter((crate) => crate.featuredAlbumId)).toEqual([]);
	});

	test('keep the copy with a note, then vinyl, then the oldest known pressing', () => {
		const pressing = { releaseId: 1, formatDetails: '', label: '' };
		const copies: Copy[] = [
			{ ...pressing, format: 'cd', pressingYear: 1970 },
			{ ...pressing, format: 'vinyl', pressingYear: null },
			{ ...pressing, format: 'vinyl', pressingYear: 2015 },
			{ ...pressing, format: 'vinyl', pressingYear: 1977 },
			{ ...pressing, format: 'cd', pressingYear: 2003, note: 'Signed' }
		];
		const [noted, oldestVinyl, newerVinyl, vinylOfUnknownYear, cd] = copies.toReversed();
		expect(copies.toSorted(compareBestCopyFirst)).toEqual([
			noted,
			oldestVinyl,
			newerVinyl,
			vinylOfUnknownYear,
			cd
		]);
	});

	for (const search of ['earth wind and fire', 'b52s', '1970s']) {
		test(`hold a match for "${search}"`, () => {
			expect(findCrates(albums, { ...START, search })).not.toHaveLength(0);
		});
	}

	test('keep every part of an address in its link', () => {
		const address = {
			grouping: 'decade',
			crateId: '1970s',
			layout: 'grid',
			albumId: 'wings-london-town',
			format: 'cd',
			hasNote: true,
			search: 'up & away'
		} as const;
		expect(parseAddress(new URL(toPath(address), 'http://localhost').searchParams)).toEqual(
			address
		);
	});
});

const LONGER_THAN_FOCUS_RESTS = 400;

const frontRecord = (page: Page) => page.locator('main p[aria-live] b');

const openPageAndWaitForItsScript = (page: Page, url: string) =>
	page.goto(url, { waitUntil: 'networkidle' });

test('reaches the last album of a crate with the keyboard', async ({ page }) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes');
	await crateLinks(page).filter({ hasText: 'Prog' }).focus();
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL('/sweet-tunes?crate=prog');
	await expect(page.getByRole('link', { name: firstInProgLink })).toBeFocused();
	await expect(frontRecord(page)).toHaveText(firstInProg.title);
	await page.keyboard.press('ArrowRight');
	await expect(frontRecord(page)).toHaveText(secondInProg.title);
	await page.keyboard.press('End');
	await expect(frontRecord(page)).toHaveText('Union');
	await page.goBack();
	await expect(crateLinks(page).filter({ hasText: 'Prog' })).toBeFocused();
});

for (const { change, linkName, moved } of [
	{ change: 'the grouping changes', linkName: 'Decade', moved: albums },
	{
		change: 'its crate opens',
		linkName: /^Prog/,
		moved: albums.filter((album) => album.genreCrate === 'Prog')
	}
]) {
	test(`moves every album in sight from where it stood when ${change}`, async ({ page }) => {
		await openPageAndWaitForItsScript(page, '/sweet-tunes');
		await page.evaluate(() =>
			Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})))
		);
		const farthestJump = page.evaluate(() => {
			const readPlaces = () =>
				new Map(
					Array.from(
						document.querySelectorAll<HTMLElement>('main [data-piece^="album "]:not([inert] *)'),
						(sleeve) => {
							const { left, width, top, bottom } = sleeve.getBoundingClientRect();
							const isHidden = getComputedStyle(sleeve).visibility === 'hidden';
							return [
								sleeve.dataset.piece!,
								{ sleeve, x: left + width / 2, top, bottom, isHidden }
							];
						}
					)
				);
			let before = readPlaces();
			type Seen = { x: number; top: number; isHidden: boolean };
			const isInSight = ({ x, top, isHidden }: Seen) =>
				!isHidden && x > 0 && x < innerWidth && top < innerHeight;
			return new Promise<{ albumIds: string[]; distance: number }>((resolve) => {
				const look = () => {
					const now = readPlaces();
					const [[piece, { sleeve }]] = now;
					if (before.get(piece)!.sleeve === sleeve) {
						before = now;
						return requestAnimationFrame(look);
					}
					const distances = [...now]
						.map(([piece, place]) => [before.get(piece)!, place])
						.filter(([old, place]) => isInSight(old) || isInSight(place))
						.map(([old, place]) => Math.hypot(place.x - old.x, place.bottom - old.bottom));
					resolve({
						albumIds: [...now.keys()].map((piece) => piece.replace('album ', '')),
						distance: Math.max(...distances)
					});
				};
				look();
			});
		});
		await page.getByRole('link', { name: linkName }).click();
		const { albumIds, distance } = await farthestJump;
		expect(albumIds.sort()).toEqual(moved.map((album) => album.id).sort());
		expect(distance).toBeLessThan(40);
	});
}

for (const { change, url, linkName } of [
	{ change: 'opens', url: '/sweet-tunes', linkName: /^Alternative & Indie/ },
	{
		change: 'goes back to the shelf',
		url: '/sweet-tunes?crate=alternative-indie',
		linkName: 'All Crates'
	}
]) {
	test(`keeps a crate and its front record together while it ${change}`, async ({ page }) => {
		await openPageAndWaitForItsScript(page, url);
		await page.evaluate(() =>
			Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})))
		);
		const cratesOnTheWay = page.evaluate(() => {
			const findPart = (piece: string) =>
				document.querySelector(`main [data-piece="${piece}"]:not([inert] *)`)!;
			const measureCrate = () => {
				const front = findPart('crate alternative-indie').getBoundingClientRect();
				const walls = findPart('walls alternative-indie').getBoundingClientRect();
				const record = findPart(
					'album 4-non-blondes-bigger-better-faster-more'
				).getBoundingClientRect();
				const toCrateWidths = (pixels: number) => pixels / front.width;
				return {
					width: front.width,
					frontHeight: toCrateWidths(front.height),
					wallsOffCenter: toCrateWidths(walls.left - front.left),
					wallsOffFloor: toCrateWidths(walls.bottom - front.bottom),
					wallsTooWide: toCrateWidths(walls.width - front.width),
					recordOffCenter: toCrateWidths(
						record.left + record.width / 2 - front.left - front.width / 2
					),
					recordAboveFloor: toCrateWidths(front.bottom - record.bottom)
				};
			};
			const oldFront = findPart('crate alternative-indie');
			let before = measureCrate();
			return new Promise<{ before: typeof before; onTheWay: (typeof before)[] }>((resolve) => {
				requestAnimationFrame(function look() {
					if (findPart('crate alternative-indie') === oldFront) {
						before = measureCrate();
						return requestAnimationFrame(look);
					}
					const moves = document
						.getAnimations()
						.filter(({ effect }) => effect!.getComputedTiming().iterations !== Infinity);
					for (const move of moves) move.pause();
					const onTheWay = [];
					for (let time = 0; time < 950; time += 50) {
						for (const move of moves) move.currentTime = time;
						onTheWay.push(measureCrate());
					}
					resolve({ before, onTheWay });
				});
			});
		});
		await page.getByRole('main').getByRole('link', { name: linkName }).click();
		const { before, onTheWay } = await cratesOnTheWay;
		expect(onTheWay[0].width).toBeCloseTo(before.width, 0);
		expect(onTheWay[0].frontHeight).toBeCloseTo(before.frontHeight, 2);
		expect(onTheWay[0].recordAboveFloor).toBeCloseTo(before.recordAboveFloor, 1);
		expect(onTheWay.at(-1)!.width).not.toBeCloseTo(before.width, 0);
		for (const crate of onTheWay) {
			expect(crate.wallsOffCenter).toBeCloseTo(0, 2);
			expect(crate.wallsOffFloor).toBeCloseTo(0, 2);
			expect(crate.wallsTooWide).toBeCloseTo(0, 2);
			expect(Math.abs(crate.recordOffCenter)).toBeLessThan(0.02);
			expect(crate.recordAboveFloor).toBeGreaterThan(0);
			expect(crate.recordAboveFloor).toBeLessThan(crate.frontHeight);
		}
	});
}

test('keeps the same album in front of each crate as the shuffle starts', async ({ page }) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes');
	await expect(page.locator('main [data-piece^="album "]')).toHaveCount(albums.length);
	await page.evaluate(() =>
		Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})))
	);
	const inFrontBeforeAndAfter = page.evaluate(() => {
		const frontCovers = [...document.querySelectorAll('main .cover:first-child')];
		const points = frontCovers
			.map((cover) => cover.getBoundingClientRect())
			.map(({ left, top, width, height }) => [left + width / 2, top + height / 4] as const)
			.filter(([x, y]) => x < innerWidth && y < innerHeight);
		const readAlbumsInFront = () =>
			points.map(
				([x, y]) =>
					document
						.elementsFromPoint(x, y)
						.map((element) => element.closest<HTMLElement>('[data-piece^="album "]'))
						.find(Boolean)?.dataset.piece
			);
		const before = readAlbumsInFront();
		return new Promise<(string | undefined)[][]>((resolve) => {
			requestAnimationFrame(function look() {
				if (frontCovers[0].isConnected) requestAnimationFrame(look);
				else resolve([before, readAlbumsInFront()]);
			});
		});
	});
	await page.getByRole('link', { name: 'Decade' }).click();
	const [before, after] = await inFrontBeforeAndAfter;
	expect(before).toContain(`album ${genreCrates[0].albums[0].id}`);
	expect(after).toEqual(before);
});

test('flips to the record behind a CD from just above its case', async ({ page }) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes?format=cd&crate=metal-hard-rock');
	const frontRecord = page.locator('.record[tabindex="0"]');
	await expect(frontRecord).toHaveAccessibleName('Aerosmith, Pump');
	const frontCase = (await frontRecord.locator('[data-case]').boundingBox())!;
	await page.mouse.click(frontCase.x + frontCase.width / 2, frontCase.y - 5);
	await expect(frontRecord).not.toHaveAccessibleName('Aerosmith, Pump');
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('flips records by wheel and by drag', async ({ page }) => {
	await page.goto('/sweet-tunes?crate=prog');
	await expect(frontRecord(page)).toHaveText(firstInProg.title);
	const stage = (await page.getByRole('region', { name: 'Prog' }).boundingBox())!;
	const [x, y] = [stage.x + stage.width / 2, stage.y + stage.height / 3];
	await page.mouse.move(x, y);
	await page.mouse.wheel(0, 60);
	await expect(frontRecord(page)).toHaveText(secondInProg.title);
	const pageOverflow = () =>
		page.evaluate(() => {
			const { scrollHeight, clientHeight } = document.documentElement;
			return scrollHeight - clientHeight;
		});
	await page.mouse.down();
	await page.mouse.move(x, y + 245, { steps: 5 });
	expect(await pageOverflow(), 'a half-flipped record adds no empty page').toBe(0);
	await page.mouse.move(x, y + 280, { steps: 5 });
	await page.mouse.up();
	await expect(frontRecord(page)).toHaveText(progAlbums[5].title);
	await page.keyboard.press('Enter');
	await expect(openRecord(page)).toBeVisible();
});

test('tunes to a record by dragging the needle and by key', async ({ page }) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes?crate=prog');
	const tuner = page.getByRole('slider');
	await expect(tuner).toHaveAttribute('aria-valuenow', '1');
	const { x, y, width, height } = (await tuner.boundingBox())!;
	await page.mouse.move(x + width * 0.1, y + height / 2);
	await page.mouse.down();
	await page.mouse.move(x + width, y + height / 2, { steps: 5 });
	await page.mouse.up();
	await expect(frontRecord(page)).toHaveText(progAlbums.at(-1)!.title);
	await page.keyboard.press('ArrowLeft');
	await expect(frontRecord(page)).toHaveText(progAlbums.at(-2)!.title);
	await expect(tuner).toBeFocused();
	await page.getByRole('link', { name: 'Grid' }).click();
	await expect(tuner).toHaveCount(0);
});

test('marks the years of a decade on the tuner', async ({ page }) => {
	await page.goto('/sweet-tunes?by=decade&crate=1970s');
	await expect(page.locator('.scale')).toContainText('1970');
	await page.getByRole('link', { name: 'All Crates' }).click();
	await expect(page.locator('.scale')).not.toContainText('1970');
});

test.describe('on a short window', () => {
	test.use({ viewport: { width: 812, height: 375 } });
	test.skip(({ hasTouch }) => !hasTouch, 'a phone on its side');

	test('shows a useful part of the crate and the tracks', async ({ page }) => {
		await page.goto('/sweet-tunes?crate=prog');
		const record = page.getByRole('link', { name: firstInProgLink });
		await record.click();
		await expect(openRecord(page)).toBeVisible();
		const track = openRecord(page)
			.getByRole('listitem')
			.filter({ hasText: firstTrackInProg.title });
		await track.scrollIntoViewIfNeeded();
		await expect(track).toBeInViewport({ ratio: 0.95 });
		await page.keyboard.press('Escape');
		await expect(openRecord(page)).toHaveCount(0);
		expect((await record.boundingBox())!.height).toBeGreaterThan(120);
	});
});

test('turns a knob one step for each click, and back to the start from the end', async ({
	page
}) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes');
	const groupings = page.getByRole('list', { name: 'Group by' });
	const knob = page.locator('.selector').filter({ has: groupings }).locator('.knob');
	for (const grouping of ['Artist', 'Decade', 'Genre']) {
		await knob.click();
		await expect(groupings.locator('[aria-current]')).toHaveText(grouping);
	}
});

test('keeps the front record when a filter removes others', async ({ page }) => {
	await page.goto('/sweet-tunes?crate=prog');
	const rush = progTabs.find(({ name }) => name === 'Rush')!;
	await page
		.getByRole('navigation')
		.getByRole('button', { name: `Rush ${rush.count} albums`, exact: true })
		.click();
	await expect(frontRecord(page)).toHaveText('2112');
	await page.getByRole('link', { name: 'Vinyl' }).click();
	await expect(page).toHaveURL('/sweet-tunes?crate=prog&format=vinyl');
	await expect(frontRecord(page)).toHaveText('2112');
});

test('lifts a record out of its crate when a filter removes it', async ({ page }) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes?crate=prog');
	const removed = page.locator(`main [data-piece="album ${firstInProg.id}"]`);
	await expect(removed).toBeVisible();
	const lift = removed.evaluate(
		(record) =>
			new Promise<{ jump: number; height: number }>((resolve) => {
				const start = record.getBoundingClientRect().bottom;
				let jump: number | undefined;
				let bottom = start;
				const look = () => {
					if (record.isConnected) {
						bottom = record.getBoundingClientRect().bottom;
						if (record.matches('[inert]')) jump ??= start - bottom;
						requestAnimationFrame(look);
					} else resolve({ jump: jump ?? Infinity, height: start - bottom });
				};
				look();
			})
	);
	await page.getByRole('link', { name: 'CD', exact: true }).click();
	const { jump, height } = await lift;
	expect(jump, 'it starts from where it stood').toBeLessThan(10);
	expect(height).toBeGreaterThan(80);
	await expect(removed).toHaveCount(0);
});

test('lays out the whole crate without moving a control', async ({ page }) => {
	await page.goto('/sweet-tunes?crate=prog');
	await expect(frontRecord(page)).toBeVisible();
	const controls = page.getByRole('banner').getByRole('link').or(page.getByRole('switch'));
	const findPlaces = () =>
		controls.evaluateAll((nodes) =>
			nodes.map((node) => {
				const { x, y, width, height } = node.getBoundingClientRect();
				return { name: node.textContent.trim(), x, y, width, height };
			})
		);
	const placesInCrate = await findPlaces();
	await page.getByRole('link', { name: 'Grid' }).click();
	const crate = page.getByRole('region', { name: 'Prog' });
	const prog = albums.filter((album) => album.genreCrate === 'Prog');
	await expect(crate.getByRole('listitem')).toHaveCount(prog.length);
	expect(await findPlaces()).toEqual(placesInCrate);
	await page.getByRole('link', { name: 'Crate', exact: true }).click();
	await expect(frontRecord(page)).toBeVisible();
});

test('loads the front record of the next crate before the records deep in this one', async ({
	page
}) => {
	const requested: string[] = [];
	page.on('request', (request) => requested.push(request.url()));
	await page.goto('/sweet-tunes');
	const findSource = async (crateIndex: number, depth: number) => {
		const cover = crateLinks(page).nth(crateIndex).locator('img').nth(depth);
		await expect(cover).not.toHaveJSProperty('currentSrc', '');
		return cover.evaluate((img: HTMLImageElement) => img.currentSrc);
	};
	const frontOfNextCrate = requested.indexOf(await findSource(1, 0));
	const deepInFirstCrate = requested.indexOf(await findSource(0, 10));
	expect(frontOfNextCrate).toBeGreaterThanOrEqual(0);
	expect(frontOfNextCrate).toBeLessThan(deepInFirstCrate);
});

test.describe('on a high-density screen', () => {
	test.use({ deviceScaleFactor: 3 });

	function watchLargestCovers(page: Page) {
		const largest: string[] = [];
		page.on('request', (request) => {
			const albumId = request.url().match(/([^/]+)-1200\.webp$/)?.[1];
			if (albumId) largest.push(albumId);
		});
		return largest;
	}

	for (const layout of ['crate', 'grid']) {
		test(`loads the largest cover once, from the press that opens its record in a ${layout}`, async ({
			page
		}) => {
			const largest = watchLargestCovers(page);
			await page.clock.install();
			await openPageAndWaitForItsScript(page, `/sweet-tunes?crate=prog&layout=${layout}`);
			await page.getByRole('link', { name: firstInProgLink }).hover();
			await page.waitForTimeout(LONGER_THAN_FOCUS_RESTS);
			expect(largest).toEqual([]);
			const holdFocusTimer = async () =>
				page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
			await holdFocusTimer();
			await page.mouse.down();
			await expect.poll(() => largest).toEqual([firstInProg.id]);
			await expect(openRecord(page)).toHaveCount(0);
			await page.clock.resume();
			await page.mouse.up();
			await expect(openRecord(page).locator('img')).toHaveJSProperty('complete', true);
			await page.waitForTimeout(LONGER_THAN_FOCUS_RESTS);
			expect(largest).toEqual([firstInProg.id]);
		});
	}

	test('loads the largest cover where focus rests, not for the records it passes', async ({
		page
	}) => {
		const largest = watchLargestCovers(page);
		await openPageAndWaitForItsScript(page, '/sweet-tunes?crate=prog');
		const record = page.locator('.record[tabindex="0"]');
		await record.focus();
		for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
		await expect(record).toBeFocused();
		const restingAlbumId = (await record.getAttribute('data-piece'))!.replace('album ', '');
		await expect.poll(() => largest).toEqual([restingAlbumId]);
	});

	test('loads the smallest cover for a record deep in a crate', async ({ page }) => {
		await page.goto('/sweet-tunes');
		const deepCover = crateLinks(page).first().locator('img').nth(10);
		await expect(deepCover).toHaveJSProperty('complete', true);
		expect(await deepCover.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(
			/-96\.webp$/
		);
	});
});

test('finds a record from the first page and returns to the crates', async ({ page }) => {
	await page.goto('/sweet-tunes');
	await page.getByRole('searchbox').pressSequentially('beatles sgt pepper');
	await expect(frontRecord(page)).toHaveText("Sgt. Pepper's Lonely Hearts Club Band");
	await page.goBack();
	await expect(page.getByRole('searchbox')).toHaveValue('');
	await expect(crateLinks(page).first()).toBeVisible();
	await page.getByRole('searchbox').fill('no such record');
	await page.getByRole('link', { name: 'Show the whole collection' }).click();
	await expect(crateLinks(page).first()).toBeVisible();
});

test('waits for a pause in typing before it searches, and lets a click overtake it', async ({
	page
}) => {
	await page.clock.install({ time: 0 });
	await openPageAndWaitForItsScript(page, '/sweet-tunes');
	await page.clock.pauseAt(60_000);
	const search = page.getByRole('searchbox');
	await search.pressSequentially('rush');
	await page.clock.runFor(200);
	await expect(page).toHaveURL('/sweet-tunes');
	await search.press('2');
	await page.clock.runFor(200);
	await expect(page).toHaveURL('/sweet-tunes');
	await page.clock.runFor(100);
	await expect(page).toHaveURL('/sweet-tunes?q=rush2');
	await search.fill('rush');
	await page.getByRole('link', { name: 'All Crates' }).click();
	await page.clock.runFor(1000);
	await expect(page).toHaveURL('/sweet-tunes');
	await expect(search).toHaveValue('');
});

for (const { place, layout } of [
	{ place: 'button beside a bin', layout: 'bin' },
	{ place: 'button above a grid', layout: 'grid' }
] as const) {
	test(`returns to all the crates from the ${place}`, async ({ page }) => {
		await page.goto(`/sweet-tunes?crate=prog&layout=${layout}`);
		await page.getByRole('link', { name: 'All Crates' }).click();
		await expect(crateLinks(page).filter({ hasText: 'Prog' })).toBeFocused();
	});
}

test('leads from a search without results to the whole collection', async ({ page }) => {
	await page.goto('/sweet-tunes?format=cd&q=zzzz');
	await expect(page.getByRole('main')).toContainText('No records match');
	await page.getByRole('link', { name: 'Show the whole collection' }).click();
	await expect(page).toHaveURL('/sweet-tunes');
	await expect(crateLinks(page)).toHaveCount(genreCrates.length);
	await expect(page.getByRole('searchbox')).toHaveValue('');
});

test('counts what the filters and the search leave', async ({ page }) => {
	await page.goto('/sweet-tunes?format=cd&q=rush');
	const found = findCrates(albums, { ...START, format: 'cd', search: 'rush' }).flatMap(
		(crate) => crate.albums
	);
	await expect(
		page.getByRole('banner').getByText(`${found.length} albums`).filter({ visible: true })
	).toHaveCount(1);
});

test('opens the same place from its link, and Back leaves it', async ({ page }) => {
	await page.goto('/sweet-tunes');
	await page.getByRole('link', { name: 'Decade' }).click();
	await crateLinks(page).filter({ hasText: '1980s' }).click();
	const crate = page.getByRole('region', { name: '1980s' });
	await expect(crate).toBeVisible();
	await page.reload();
	await expect(crate).toBeVisible();
	await page.goBack();
	await expect(crateLinks(page).filter({ hasText: '1980s' })).toBeVisible();
});

test('asks at once for covers as large on the way back to the shelf as in the open crate', async ({
	page
}) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes?crate=prog');
	const readCoverSizes = () =>
		page.evaluate(() =>
			Object.fromEntries(
				[...document.querySelectorAll<HTMLElement>('main [data-piece^="album "]')]
					.filter((piece) => !piece.closest('[inert]') && piece.style.opacity !== '0')
					.map((piece) => [piece.dataset.piece!, piece.querySelector('img')?.sizes])
			)
		);
	const sizesInCrate = await readCoverSizes();
	expect(Object.keys(sizesInCrate).length).toBeGreaterThan(5);
	await page.getByRole('link', { name: 'All Crates' }).click();
	await expect(crateLinks(page).first()).toBeVisible();
	expect(await readCoverSizes()).toMatchObject(sizesInCrate);
	const lazyAlbums = await page
		.locator('main [data-piece^="album "]:not([inert] *):has(img[loading="lazy"])')
		.evaluateAll((pieces: HTMLElement[]) => pieces.map((piece) => piece.dataset.piece!));
	expect(lazyAlbums.filter((piece) => piece in sizesInCrate)).toEqual([]);
});

test('starts the way back to the shelf with the front record as bright as in the crate', async ({
	page
}) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes?crate=prog');
	await page.getByRole('navigation').getByRole('button', { name: 'Rush' }).click();
	await expect(frontRecord(page)).toHaveText('2112');
	await expect(page.locator('.record[tabindex="0"]')).toHaveCSS('--shade', '0');
	const shadeAtStart = page.evaluate(
		() =>
			new Promise<number>((resolve) => {
				requestAnimationFrame(function look() {
					const sleeve = document.querySelector('.cover[data-piece="album rush-2112"]');
					if (!sleeve) return requestAnimationFrame(look);
					for (const move of document.getAnimations()) move.currentTime = 0;
					resolve(Number(getComputedStyle(sleeve, '::after').opacity));
				});
			})
	);
	await page.getByRole('link', { name: 'All Crates' }).click();
	expect(await shadeAtStart).toBeLessThan(0.05);
});

for (const { change, url, linkName } of [
	{
		change: 'a crate goes back to the shelf',
		url: '/sweet-tunes?crate=prog',
		linkName: 'All Crates'
	},
	{ change: 'the grouping changes', url: '/sweet-tunes', linkName: 'Decade' }
]) {
	test(`lets two sleeves trade places once at most while ${change}`, async ({ page }) => {
		await openPageAndWaitForItsScript(page, url);
		const stacksOnTheWay = page.evaluate(
			() =>
				new Promise<string[][]>((resolve) => {
					const oldSleeve = document.querySelector('main [data-piece^="album "]');
					const { top } = document.querySelector('main')!.getBoundingClientRect();
					const points: [number, number][] = [];
					for (let x = 20; x < innerWidth; x += 80)
						for (let y = top + 20; y < innerHeight; y += 80) points.push([x, y]);
					const readStack = ([x, y]: [number, number]) => {
						const pieces = document
							.elementsFromPoint(x, y)
							.map((element) => element.closest<HTMLElement>('[data-piece^="album "]'))
							.map((sleeve) => sleeve?.dataset.piece ?? '');
						return [...new Set(pieces)].filter(Boolean);
					};
					requestAnimationFrame(function look() {
						const sleeve = document.querySelector('main [data-piece^="album "]:not([inert] *)');
						if (!sleeve || sleeve === oldSleeve) return requestAnimationFrame(look);
						const moves = document
							.getAnimations()
							.filter(({ effect }) => effect!.getComputedTiming().iterations !== Infinity);
						for (const move of moves) move.pause();
						const stacks = [];
						for (let time = 0; time < 950; time += 10) {
							for (const move of moves) move.currentTime = time;
							stacks.push(...points.map(readStack));
						}
						resolve(stacks);
					});
				})
		);
		await page.getByRole('link', { name: linkName }).click();
		const tradesByPair = new Map<string, { isInNameOrder: boolean; trades: number }>();
		for (const stack of await stacksOnTheWay) {
			stack.forEach((upper, depth) => {
				for (const lower of stack.slice(depth + 1)) {
					const isInNameOrder = upper < lower;
					const pair = isInNameOrder ? `${upper}, ${lower}` : `${lower}, ${upper}`;
					const before = tradesByPair.get(pair) ?? { isInNameOrder, trades: 0 };
					const trades = before.trades + Number(before.isInNameOrder !== isInNameOrder);
					tradesByPair.set(pair, { isInNameOrder, trades });
				}
			});
		}
		expect(tradesByPair.size).toBeGreaterThan(20);
		expect([...tradesByPair].filter(([, { trades }]) => trades > 1)).toEqual([]);
	});
}

test('draws the spine of a CD as wide for its size on the shelf as in its crate', async ({
	page
}) => {
	const readSpine = (caseInView: string) =>
		page
			.locator(caseInView)
			.first()
			.evaluate((jewelCase) => {
				const cover = jewelCase.querySelector('img, p')!;
				const { left, width } = jewelCase.getBoundingClientRect();
				return (cover.getBoundingClientRect().left - left) / width;
			});
	await openPageAndWaitForItsScript(page, '/sweet-tunes?format=cd');
	const spineOnShelf = await readSpine('.cover:first-child [data-case="jewel"]');
	await openPageAndWaitForItsScript(page, '/sweet-tunes?format=cd&crate=prog');
	const spineInCrate = await readSpine('.record[tabindex="0"] [data-case="jewel"]');
	expect(spineOnShelf).toBeGreaterThan(0.03);
	expect(spineInCrate).toBeCloseTo(spineOnShelf, 2);
});

test('borders the cover of a CD evenly with plastic', async ({ page }) => {
	await openPageAndWaitForItsScript(page, '/sweet-tunes?format=cd&crate=prog');
	const borders = await page
		.locator('.record[tabindex="0"] [data-case="jewel"]')
		.evaluate((jewelCase) => {
			const plastic = jewelCase.getBoundingClientRect();
			const cover = jewelCase.querySelector('img, p')!.getBoundingClientRect();
			const spine = parseFloat(getComputedStyle(jewelCase, '::before').width);
			return {
				top: cover.top - plastic.top,
				right: plastic.right - cover.right,
				bottom: plastic.bottom - cover.bottom,
				left: cover.left - plastic.left - spine
			};
		});
	expect(borders.top).toBeGreaterThan(2);
	for (const border of Object.values(borders)) expect(border).toBeCloseTo(borders.top, 0);
});

test('shows only the records with a note', async ({ page }) => {
	await page.goto('/sweet-tunes');
	await page.getByRole('link', { name: 'Notes' }).click();
	const noted = albums.filter((album) => album.copy.note);
	await expect(crateLinks(page)).toHaveCount(new Set(noted.map((album) => album.genreCrate)).size);
});

test('fits the screen without sideways scrolling', async ({ page }) => {
	await page.goto('/sweet-tunes');
	await expect(crateLinks(page).first()).toBeVisible();
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBe(0);
});

test.describe('at every width of the shelf', () => {
	test.skip(({ viewport }) => viewport!.width < 640, 'the test sets its own window size');

	test('stands at most seven crates in a row and centers a short row', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.setViewportSize({ width: 2560, height: 1300 });
		await page.goto('/sweet-tunes');
		await expect(crateLinks(page).first()).toBeVisible();
		const places = await crateLinks(page).evaluateAll((crates) =>
			crates.map((crate) => {
				const { left, right, top } = crate.getBoundingClientRect();
				return { left, right, top };
			})
		);
		const [firstRow, lastRow] = [...Map.groupBy(places, ({ top }) => top).values()];
		expect(firstRow).toHaveLength(7);
		expect(lastRow.length).toBeLessThan(7);
		for (const row of [firstRow, lastRow])
			expect(row[0].left).toBeCloseTo(2560 - row.at(-1)!.right, 0);
	});

	for (const width of [700, 760, 1000, 1280]) {
		test(`hides the bottom of each cover behind its crate front at ${width} pixels`, async ({
			page
		}) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto('/sweet-tunes');
			await expect(crateLinks(page).first()).toBeVisible();
			const cratesWithCoverOutOfPlace = await crateLinks(page).evaluateAll((crates) =>
				crates
					.filter((crate) => {
						const front = crate.querySelector('.front')!.getBoundingClientRect();
						const [frontCoverBottom, ...otherCoverBottoms] = [
							...crate.querySelectorAll('.cover')
						].map((cover) => cover.getBoundingClientRect().bottom);
						return (
							frontCoverBottom <= front.top ||
							Math.max(frontCoverBottom, ...otherCoverBottoms) > front.bottom
						);
					})
					.map((crate) => crate.textContent)
			);
			expect(cratesWithCoverOutOfPlace).toEqual([]);
		});
	}
});

const openRecord = (page: Page) => page.getByRole('dialog');

test.describe('an open record', () => {
	const inCrate = '/sweet-tunes?by=artist&crate=elton-john';
	const signed = `${inCrate}&record=elton-john-goodbye-yellow-brick-road`;

	test('opens from the crate with its tracks, and Back puts it away', async ({ page }) => {
		await page.goto('/sweet-tunes?crate=prog');
		await page.getByRole('link', { name: firstInProgLink }).click();
		await expect(openRecord(page)).toContainText(
			`${firstInProg.artist} · ${firstInProg.originalYear}`
		);
		await expect(
			openRecord(page).getByRole('listitem').filter({ hasText: firstTrackInProg.title })
		).toBeVisible();
		await page.goBack();
		await expect(openRecord(page)).toHaveCount(0);
		await expect(page).toHaveURL('/sweet-tunes?crate=prog');
	});

	test('shows every track time in full beside a long name and a scrollbar', async ({ page }) => {
		await page.goto('/sweet-tunes?crate=prog&record=rush-2112');
		const tracklist = openRecord(page).getByRole('region', { name: 'Tracklist' });
		await expect(tracklist.getByRole('time').first()).toHaveText('20:33');
		const findCutOffTimes = () =>
			tracklist.evaluate((region: HTMLElement) => {
				const WIDEST_THIN_SCROLLBAR = 15;
				const edge = region.getBoundingClientRect().right - WIDEST_THIN_SCROLLBAR;
				return [...region.querySelectorAll('time')]
					.filter((time) => {
						const text = document.createRange();
						text.selectNodeContents(time);
						return text.getBoundingClientRect().right > edge;
					})
					.map((time) => time.textContent);
			});
		await expect.poll(findCutOffTimes).toEqual([]);
	});

	for (const { format, crate, name } of [
		{ format: 'vinyl', crate: 'prog', name: firstInProgLink },
		{ format: 'cd', crate: 'jazz-fusion', name: 'Casiopea, Mint Jams' }
	]) {
		test(`slides a ${format} out of its resting sleeve, and back before it leaves`, async ({
			page
		}) => {
			const watchUntil = (isDone: 'disc shows' | 'dialog closes') =>
				page.evaluate(
					(isDone) =>
						new Promise<{
							discs: number;
							tracks: number;
							offset: number;
							offsetSoonAfter: number;
							sleeveMoves: boolean;
							sleeveOpacity: string;
						}>((resolve) => {
							const centerOf = (element: Element) => {
								const { left, width } = element.getBoundingClientRect();
								return left + width / 2;
							};
							const look = () => {
								const dialog = document.querySelector('dialog');
								const sleeve = dialog?.querySelector('.object .sleeve');
								const cover = sleeve?.querySelector('img');
								if (!dialog || !sleeve || !cover) return requestAnimationFrame(look);
								const discs = dialog.querySelectorAll('.object .disc');
								const [disc] = discs;
								const isDiscShown = disc && getComputedStyle(disc).opacity !== '0';
								if (isDone === 'disc shows' ? !isDiscShown : dialog.open)
									return requestAnimationFrame(look);
								const readOffsetAt = (time: number) => {
									if (!disc) return 0;
									for (const slide of disc.getAnimations()) slide.currentTime = time;
									return Math.abs(centerOf(disc) - centerOf(cover));
								};
								resolve({
									discs: discs.length,
									tracks: dialog.querySelectorAll('ol li').length,
									offset: readOffsetAt(0),
									offsetSoonAfter: readOffsetAt(100),
									sleeveMoves: sleeve.getAnimations().length > 0,
									sleeveOpacity: getComputedStyle(sleeve).opacity
								});
							};
							look();
						}),
					isDone
				);

			await page.goto(`/sweet-tunes?crate=${crate}`);
			const discShows = watchUntil('disc shows');
			await page.getByRole('link', { name }).click();
			await expect(openRecord(page)).toBeVisible();
			await expect(openRecord(page).locator('ol li').first()).toHaveCSS('opacity', '0');
			const start = await discShows;
			expect(start.sleeveMoves).toBe(false);
			expect(start.offset, 'the cover hides the disc').toBeLessThan(1);
			expect(start.offsetSoonAfter, 'the disc is in sight at once').toBeGreaterThan(20);
			expect(start.tracks).toBeGreaterThan(0);
			const dialogCloses = watchUntil('dialog closes');
			await page.keyboard.press('Escape');
			const close = await dialogCloses;
			expect(close.discs).toBe(0);
			expect(close.sleeveOpacity, 'the record stays in sight on its way back').toBe('1');
		});
	}

	for (const { part, window, scroller } of [
		{ part: 'disc rolls out', window: { width: 1280, height: 640 }, scroller: 'dialog' },
		{
			part: 'note lifts off its cover',
			window: { width: 760, height: 900 },
			scroller: 'main > section'
		}
	]) {
		test(`opens without a passing scrollbar while the ${part}`, async ({ page, viewport }) => {
			test.skip(viewport!.width < 640, 'the test sets its own window size');
			await page.setViewportSize(window);
			await openPageAndWaitForItsScript(page, `${inCrate}&layout=grid&q=yellow+brick`);
			const mostHidden = page.evaluate(
				(scroller) =>
					new Promise<number>((resolve) => {
						let most = 0;
						const look = () => {
							const { scrollHeight, clientHeight } = document.querySelector(scroller) ?? {
								scrollHeight: 0,
								clientHeight: 0
							};
							most = Math.max(most, scrollHeight - clientHeight);
							const note = document.querySelector('dialog .note');
							const movingParts = document
								.getAnimations()
								.filter((animation) => animation.effect!.getTiming().iterations !== Infinity);
							if (note && document.querySelector('dialog .disc') && movingParts.length === 0)
								resolve(most);
							else requestAnimationFrame(look);
						};
						look();
					}),
				scroller
			);
			await page.locator('main li').getByRole('link').click();
			expect(await mostHidden).toBe(0);
		});
	}

	test('returns the focus to its crate after Escape', async ({ page }) => {
		await page.goto('/sweet-tunes?crate=prog');
		const record = page.getByRole('link', { name: firstInProgLink });
		await record.press('Enter');
		await expect(openRecord(page).getByRole('button', { name: 'Put it Back' })).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(openRecord(page)).toHaveCount(0);
		await expect(record).toBeFocused();
	});

	test('closes on a click beside it, and not on a click on it', async ({ page }) => {
		await page.goto('/sweet-tunes?crate=prog');
		await page.getByRole('link', { name: firstInProgLink }).click();
		await openRecord(page).getByRole('heading').click();
		await openRecord(page).locator('.sleeve img').click();
		await expect(page).toHaveURL(/record=/);
		await page.mouse.click(3, page.viewportSize()!.height / 2);
		await expect(openRecord(page)).toHaveCount(0);
		await expect(page).toHaveURL('/sweet-tunes?crate=prog');
	});

	test('opens again while it closes', async ({ page }) => {
		await page.goto('/sweet-tunes?crate=prog');
		const record = page.getByRole('link', { name: firstInProgLink });
		await record.press('Enter');
		const putBack = openRecord(page).getByRole('button', { name: 'Put it Back' });
		await expect(putBack).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(record).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(putBack).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(openRecord(page)).toHaveCount(0);
	});

	test('goes back one page after a double click', async ({ page }) => {
		await page.goto('/sweet-tunes');
		await crateLinks(page).filter({ hasText: 'Prog' }).click();
		await page.getByRole('link', { name: firstInProgLink }).click();
		await openRecord(page).getByRole('button', { name: 'Put it Back' }).dblclick();
		await expect(openRecord(page)).toHaveCount(0);
		await expect(page).toHaveURL('/sweet-tunes?crate=prog');
	});

	test('browses to the records beside it, and Back leaves in one step', async ({ page }) => {
		const [last, beforeLast] = [progAlbums.at(-1)!, progAlbums.at(-2)!];
		const title = openRecord(page).getByRole('heading');
		await page.goto('/sweet-tunes?crate=prog');
		await page.getByRole('navigation').getByRole('button').last().click();
		await page.keyboard.press('End');
		await page.getByRole('link', { name: `${last.artist}, ${last.title}` }).click();
		await expect(title).toHaveText(last.title);
		await expect(openRecord(page).getByRole('button', { name: 'Next record' })).toBeDisabled();
		await openRecord(page).getByRole('button', { name: 'Previous record' }).click();
		await expect(title).toHaveText(beforeLast.title);
		await expect(page).toHaveURL(`/sweet-tunes?crate=prog&record=${beforeLast.id}`);
		await page.keyboard.press('ArrowRight');
		await expect(title).toHaveText(last.title);
		await page.keyboard.press('ArrowLeft');
		await expect(title).toHaveText(beforeLast.title);
		await page.goBack();
		await expect(openRecord(page)).toHaveCount(0);
		await expect(page).toHaveURL('/sweet-tunes?crate=prog');
		await expect(frontRecord(page)).toHaveText(beforeLast.title);
		await expect(
			page.getByRole('link', { name: `${beforeLast.artist}, ${beforeLast.title}` })
		).toBeFocused();
	});

	test('opens from its own link and closes to its crate', async ({ page }) => {
		await page.goto(signed);
		await openRecord(page).getByRole('button', { name: 'Put it Back' }).click();
		await expect(openRecord(page)).toHaveCount(0);
		await expect(page).toHaveURL(inCrate);
		await expect(frontRecord(page)).toHaveText('Goodbye Yellow Brick Road');
	});

	test('links its copy to Discogs and shows the note on that copy', async ({ page }) => {
		const { releaseId } = albums.find(({ id }) => signed.endsWith(id))!.copy;
		await page.goto(signed);
		const pressing = openRecord(page).getByRole('link', { name: 'Pressing Details' });
		await expect(pressing).toContainText(/1973.*MCA Records/);
		await expect(pressing).toHaveAttribute('href', `https://www.discogs.com/release/${releaseId}`);
		await expect(pressing).toHaveAttribute('target', '_blank');
		await expect(openRecord(page).getByText(/Signed by\s*Nigel Olsson\./)).toBeVisible();
	});

	for (const { albumId, pressed } of [
		{ albumId: 'tool-lateralus', pressed: 'About 2011' },
		{ albumId: 'boston-boston', pressed: 'Unknown' }
	]) {
		test(`says "${pressed}" for a pressing without a known year`, async ({ page }) => {
			await page.goto(`/sweet-tunes?record=${albumId}`);
			await expect(
				openRecord(page).getByRole('definition').filter({ hasText: pressed })
			).toBeVisible();
		});
	}
});

test('splits a short note into label lines, and refuses a long one', ({ viewport }) => {
	test.skip(viewport!.width < 640, 'no browser, so one project is enough');
	expect(toLabelLines('Signed by Nigel Olsson.')).toEqual(['Signed by', 'Nigel Olsson.']);
	expect(toLabelLines('Found in a box that my uncle left behind')).toBeNull();
});

test('plays sounds only while the sound switch is on, and remembers it', async ({ page }) => {
	await page.addInitScript(() => {
		const played: number[] = [];
		Object.assign(window, { played });
		window.AudioBufferSourceNode = class extends AudioBufferSourceNode {
			override start() {
				played.push(this.buffer!.duration);
				super.start();
			}
		};
	});
	const NAMES = { knob: 0.3, switch: 0.16, sleeve: 1.25, needle: 3.2 };
	const findPlayed = async () => {
		const seconds = await page.evaluate<number[]>('played');
		return seconds.map(
			(duration) =>
				Object.entries(NAMES).find(([, length]) => Math.abs(length - duration) < 0.08)?.[0]
		);
	};
	const loaded: string[] = [];
	page.on('request', (request) => {
		if (/\.(wav|mp3)$/.test(request.url())) loaded.push(request.url());
	});
	const soundSwitch = page.getByRole('switch', { name: 'Sound' });

	await openPageAndWaitForItsScript(page, '/sweet-tunes?crate=prog');
	await expect(soundSwitch).not.toBeChecked();
	await page.getByRole('link', { name: 'Vinyl' }).click();
	await expect(page).toHaveURL(/format=vinyl/);
	expect(await findPlayed()).toEqual([]);
	expect(loaded).toEqual([]);

	await soundSwitch.click();
	await expect.poll(findPlayed).toEqual(['switch']);
	await page.getByRole('link', { name: 'All', exact: true }).click();
	await expect.poll(findPlayed).toEqual(['switch', 'knob']);
	await page.getByRole('link', { name: firstInProgLink }).click();
	await expect.poll(findPlayed).toEqual(['switch', 'knob', 'sleeve', 'needle']);
	await page.keyboard.press('Escape');
	await expect.poll(findPlayed).toEqual(['switch', 'knob', 'sleeve', 'needle', 'sleeve']);

	await page.reload();
	await expect(soundSwitch).toBeChecked();
	await page.getByRole('switch', { name: 'Motion' }).click();
	await expect.poll(findPlayed).toEqual(['switch']);
	await soundSwitch.click();
	await page.getByRole('link', { name: 'Vinyl' }).click();
	await expect(page).toHaveURL(/format=vinyl/);
	expect(await findPlayed()).toEqual(['switch']);
});

test.describe('the motion switch', () => {
	const spinning = (page: Page) =>
		openRecord(page).evaluate((dialog) =>
			dialog
				.getAnimations({ subtree: true })
				.some((animation) => animation.effect!.getComputedTiming().iterations === Infinity)
		);
	const firstRecordInProg = `/sweet-tunes?crate=prog&record=${firstInProg.id}`;

	for (const { setting, isOn } of [
		{ setting: 'reduce', isOn: false },
		{ setting: 'no-preference', isOn: true }
	] as const) {
		test(`starts from the "${setting}" setting and remembers a change`, async ({ page }) => {
			await page.emulateMedia({ reducedMotion: setting });
			await page.goto(firstRecordInProg);
			await expect.poll(() => spinning(page)).toBe(isOn);
			await page.keyboard.press('Escape');
			const motionSwitch = page.getByRole('switch', { name: 'Motion' });
			await expect(motionSwitch).toBeChecked({ checked: isOn });
			await motionSwitch.click();
			await page.goto(firstRecordInProg);
			await expect.poll(() => spinning(page)).toBe(!isOn);
		});
	}

	test('holds the stars still until motion is on', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await openPageAndWaitForItsScript(page, '/sweet-tunes');
		await page.addStyleTag({ content: '.sweet-tunes { opacity: 0; }' });
		const starsMove = async () => !(await page.screenshot()).equals(await page.screenshot());
		await expect.poll(starsMove).toBe(false);
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await expect.poll(starsMove).toBe(true);
	});

	const countMovesOnShelf = (page: Page) =>
		page
			.getByRole('list', { name: 'Crates' })
			.evaluate((crates) => crates.getAnimations({ subtree: true }).length);

	test('does not replay the last shuffle', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await openPageAndWaitForItsScript(page, '/sweet-tunes');
		await page.getByRole('link', { name: 'Decade' }).click();
		await expect(crateLinks(page).filter({ hasText: '1980s' })).toBeVisible();
		await page.getByRole('switch', { name: 'Motion' }).click();
		expect(await countMovesOnShelf(page)).toBe(0);
	});

	test('does not drop crates that are already in place', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/sweet-tunes');
		await page.getByRole('switch', { name: 'Motion' }).click();
		expect(await countMovesOnShelf(page)).toBe(0);
	});

	test.describe('without JavaScript', () => {
		test.use({ javaScriptEnabled: false });

		test('is disabled', async ({ page }) => {
			await page.goto('/sweet-tunes');
			await expect(page.getByRole('switch', { name: 'Motion' })).toBeDisabled();
		});
	});
});
