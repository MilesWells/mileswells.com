import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

test('fits the screen without sideways scrolling', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBe(0);
});

test('copies the address that the email link uses', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/');
	const mailto = await page.locator('a[href^="mailto:"]').getAttribute('href');
	await page.getByRole('button', { name: 'Copy email address', disabled: false }).click();
	await expect(page.getByRole('status')).toHaveText('Copied to clipboard');
	expect(`mailto:${await page.evaluate(() => navigator.clipboard.readText())}`).toBe(mailto);
});

test('serves the resume as a PDF', async ({ page }) => {
	await page.goto('/');
	const href = await page.getByRole('link', { name: 'Resume' }).getAttribute('href');
	const resume = await page.request.get(href!);
	expect(resume.headers()['content-type']).toContain('application/pdf');
	expect((await resume.body()).subarray(0, 5).toString()).toBe('%PDF-');
});

test.describe('the way to the record collection and back', () => {
	const jump = (page: Page) => page.locator('[data-record-jump]');
	const toSweetTunes = (page: Page) => page.getByRole('link', { name: 'Record collection' });
	const isShown = (page: Page, name: string) =>
		expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

	test('jumps through a record and leaves nothing of it behind', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		await toSweetTunes(page).click();
		await expect(jump(page)).toBeAttached();
		await expect(jump(page)).not.toBeAttached();
		await isShown(page, 'Sweet Tunes');
		await page.getByRole('link', { name: 'Miles Wells' }).click();
		await expect(jump(page)).toBeAttached();
		await expect(jump(page)).not.toBeAttached();
		await isShown(page, 'Miles Wells');
		await expect(page.locator('main')).toHaveCount(1);
		await expect.poll(() => page.workers().length, 'workers that still draw stars').toBe(0);
	});

	for (const { moment, sweetTunesPages } of [
		{ moment: 'before the pages swap', sweetTunesPages: 0 },
		{ moment: 'after the pages swap', sweetTunesPages: 1 }
	]) {
		test(`stays on the resume when Back comes ${moment}`, async ({ page }) => {
			await page.goto('/', { waitUntil: 'networkidle' });
			await toSweetTunes(page).click();
			await expect(jump(page)).toBeAttached();
			await expect(page.locator('.sweet-tunes')).toHaveCount(sweetTunesPages);
			await page.goBack();
			await expect(jump(page)).not.toBeAttached();
			await isShown(page, 'Miles Wells');
			await page.waitForTimeout(1200);
			await expect(page).toHaveURL('/');
			await isShown(page, 'Miles Wells');
			await expect(page.locator('main')).toHaveCount(1);
		});
	}

	test('spins the record until the covers in view are loaded', async ({ page }) => {
		let letCoversLoad = () => {};
		const coversMayLoad = new Promise<void>((resolve) => (letCoversLoad = resolve));
		await page.route('**/music/covers/**', async (route) => {
			await coversMayLoad;
			await route.continue();
		});
		await page.goto('/', { waitUntil: 'networkidle' });
		await toSweetTunes(page).click();
		await expect(page.locator('.sweet-tunes')).toBeAttached();
		const LONGER_THAN_THE_REST_OF_THE_JUMP = 2500;
		await page.waitForTimeout(LONGER_THAN_THE_REST_OF_THE_JUMP);
		await expect(jump(page)).toBeAttached();
		letCoversLoad();
		await expect(jump(page)).not.toBeAttached();
		const missingCovers = await page.locator('.sweet-tunes main img').evaluateAll(
			(covers: HTMLImageElement[]) =>
				covers.filter((cover) => {
					const { left, right, top, bottom } = cover.getBoundingClientRect();
					const isInView =
						right >= 1 && left <= innerWidth - 1 && bottom >= 1 && top <= innerHeight - 1;
					return isInView && !cover.complete;
				}).length
		);
		expect(missingCovers).toBe(0);
	});

	test('changes the page at once when motion is reduced', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.evaluate(() => {
			new MutationObserver(() => {
				if (document.querySelector('[data-record-jump]')) document.body.dataset.hasJumped = '';
			}).observe(document.body, { childList: true });
		});
		await toSweetTunes(page).click();
		await isShown(page, 'Sweet Tunes');
		await expect(page.locator('body')).not.toHaveAttribute('data-has-jumped');
	});
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('shows the resume', async ({ page }) => {
		await page.goto('/');
		for (const name of ['Experience', 'Skills', 'Education'])
			await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
	});

	test('disables the copy button', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('button', { name: 'Copy email address' })).toBeDisabled();
	});
});
