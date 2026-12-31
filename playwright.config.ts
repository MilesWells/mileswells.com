import { defineConfig } from '@playwright/test';

const PORT = process.env.VERIFY_PORT ?? '4173';
const BASE = `http://localhost:${PORT}/`;

export default defineConfig({
	testDir: 'tests',
	outputDir: 'tests/results',
	reporter: 'list',
	use: {
		baseURL: BASE,
		channel: 'chrome',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure'
	},
	webServer: {
		command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
		url: BASE,
		reuseExistingServer: false
	},
	projects: [
		{ name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
		{ name: 'phone', use: { viewport: { width: 375, height: 812 }, hasTouch: true } }
	]
});
