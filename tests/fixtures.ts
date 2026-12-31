import { test as base, expect } from '@playwright/test';

export { expect };

export const test = base.extend({
	page: async ({ page }, use) => {
		const problems: string[] = [];
		page.on('pageerror', (error) => problems.push(`uncaught ${error.stack ?? error.message}`));
		page.on('console', (message) => {
			if (message.type() === 'error') problems.push(`console.error ${message.text()}`);
		});
		page.on('response', (response) => {
			if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
		});
		await use(page);
		expect(problems, 'no console errors, exceptions, or failed requests').toEqual([]);
	}
});
