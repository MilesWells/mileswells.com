import { expect, test } from './fixtures.ts';

test('fits the screen without sideways scrolling', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBe(0);
});

test('copies the address that the email link uses, once the script can run', async ({
	page,
	context
}) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	let releaseScripts = () => {};
	const scriptsReleased = new Promise<void>((resolve) => (releaseScripts = resolve));
	await page.route('**/*.js', async (route) => {
		await scriptsReleased;
		await route.continue();
	});
	await page.goto('/', { waitUntil: 'commit' });
	const copyButton = page.getByRole('button', { name: 'Copy email address' });
	await expect(copyButton).toBeDisabled();
	releaseScripts();
	const mailto = await page.locator('a[href^="mailto:"]').getAttribute('href');
	await copyButton.click();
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

test('leads to the record collection', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'Record collection' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Sweet Tunes' })).toBeVisible();
	await page.getByRole('link', { name: 'Miles Wells' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Miles Wells' })).toBeVisible();
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('shows the resume', async ({ page }) => {
		await page.goto('/');
		for (const name of ['Experience', 'Skills', 'Education'])
			await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
	});
});
