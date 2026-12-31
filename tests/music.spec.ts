import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { findCrates, GROUPINGS, parseAddress, START, toPath } from '../src/lib/music/browse.ts';
import type { Album } from '../src/lib/music/collection.ts';
import { expect, test } from './fixtures.ts';

const albums: Album[] = JSON.parse(readFileSync('src/lib/music/albums.json', 'utf8'));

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

	test('file a large artist alone, a small one by letter, and Various last', () => {
		const crates = findCrates(albums, { ...START, grouping: 'artist' });
		const crateOf = (artist: string) =>
			crates.find((crate) => crate.albums.some((album) => album.artist === artist))?.name;
		expect(crateOf('The Beatles')).toBe('The Beatles');
		expect(crateOf('The Band')).toBe('B');
		expect(crateOf('10cc')).toBe('0-9');
		expect(crates.at(-1)?.name).toBe('Various');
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
			format: 'cd',
			hasNote: true,
			search: 'up & away'
		} as const;
		expect(parseAddress(new URL(toPath(address), 'http://localhost').searchParams)).toEqual(
			address
		);
	});
});

const frontRecord = (page: Page) => page.locator('main p[aria-live] b');

test('reaches the last album of a crate with the keyboard', async ({ page }) => {
	await page.goto('/music');
	await crateLinks(page).filter({ hasText: 'Prog' }).focus();
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL('/music?crate=prog');
	await expect(frontRecord(page)).toHaveText('Alpha');
	await page.keyboard.press('ArrowRight');
	await expect(frontRecord(page)).toHaveText('Automatic Man');
	await page.keyboard.press('End');
	await expect(frontRecord(page)).toHaveText('Union');
});

test('flips records by wheel and by drag', async ({ page }) => {
	await page.goto('/music?crate=prog');
	await expect(frontRecord(page)).toHaveText('Alpha');
	const stage = (await page.getByRole('region', { name: 'Prog' }).boundingBox())!;
	const [x, y] = [stage.x + stage.width / 2, stage.y + stage.height / 3];
	await page.mouse.move(x, y);
	await page.mouse.wheel(0, 60);
	await expect(frontRecord(page)).toHaveText('Automatic Man');
	await page.mouse.down();
	await page.mouse.move(x, y + 280, { steps: 5 });
	await page.mouse.up();
	await expect(frontRecord(page)).toHaveText('Six Degrees Of Inner Turbulence');
});

test.describe('on a short window', () => {
	test.use({ viewport: { width: 812, height: 375 } });
	test.skip(({ hasTouch }) => !hasTouch, 'a phone on its side');

	test('shows a useful part of the crate', async ({ page }) => {
		await page.goto('/music?crate=prog');
		const record = page.getByRole('button', { name: 'Asia, Alpha' });
		await expect(record).toBeVisible();
		expect((await record.boundingBox())!.height).toBeGreaterThan(120);
	});
});

test('keeps the front record when a filter removes others', async ({ page }) => {
	await page.goto('/music?crate=prog');
	await page.getByRole('navigation').getByRole('button', { name: 'Rush' }).click();
	await expect(frontRecord(page)).toHaveText('2112');
	await page.getByRole('link', { name: 'CD', exact: true }).click();
	await expect(page).toHaveURL('/music?crate=prog&format=cd');
	await expect(frontRecord(page)).toHaveText('2112');
});

test('lays out the whole crate', async ({ page }) => {
	await page.goto('/music?crate=prog');
	await page.getByRole('link', { name: 'Lay it out' }).click();
	const crate = page.getByRole('region', { name: 'Prog' });
	const prog = albums.filter((album) => album.genreCrate === 'Prog');
	await expect(crate.getByRole('listitem')).toHaveCount(prog.length);
	await page.getByRole('link', { name: 'Back in the crate' }).click();
	await expect(frontRecord(page)).toBeVisible();
});

test('finds a record from the first page and returns to the crates', async ({ page }) => {
	await page.goto('/music');
	await page.getByRole('searchbox').pressSequentially('beatles sgt pepper');
	await expect(frontRecord(page)).toHaveText("Sgt. Pepper's Lonely Hearts Club Band");
	await page.goBack();
	await expect(page.getByRole('searchbox')).toHaveValue('');
	await expect(crateLinks(page).first()).toBeVisible();
	await page.getByRole('searchbox').fill('no such record');
	await page.getByRole('link', { name: 'Show the whole collection' }).click();
	await expect(crateLinks(page).first()).toBeVisible();
});

test('opens the same place from its link, and Back leaves it', async ({ page }) => {
	await page.goto('/music');
	await page.getByRole('link', { name: 'Decade' }).click();
	await crateLinks(page).filter({ hasText: '1980s' }).click();
	const crate = page.getByRole('region', { name: '1980s' });
	await expect(crate).toBeVisible();
	await page.reload();
	await expect(crate).toBeVisible();
	await page.goBack();
	await expect(crateLinks(page).filter({ hasText: '1980s' })).toBeVisible();
});

test('shows only the records with a note', async ({ page }) => {
	await page.goto('/music');
	await page.getByRole('link', { name: 'Notes' }).click();
	const noted = albums.filter((album) => album.copies.some((copy) => copy.note));
	await expect(crateLinks(page)).toHaveCount(new Set(noted.map((album) => album.genreCrate)).size);
});

test('fits the screen without sideways scrolling', async ({ page }) => {
	await page.goto('/music');
	await expect(crateLinks(page).first()).toBeVisible();
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBe(0);
});
