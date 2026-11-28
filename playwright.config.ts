import { defineConfig } from "@playwright/test";

export default defineConfig({
	testDir: "./tests/e2e",
	testMatch: "**/*.smoke.ts",
	timeout: 90_000,
	expect: { timeout: 15_000 },
	workers: 1,
	forbidOnly: !!process.env.CI,
	retries: 0,
	use: {
		browserName: "chromium",
		headless: true,
		baseURL: "http://127.0.0.1:4173/diablo_web/",
		viewport: { width: 960, height: 720 },
		trace: "retain-on-failure",
		screenshot: "only-on-failure",
	},
	webServer: {
		command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
		url: "http://127.0.0.1:4173/diablo_web/",
		reuseExistingServer: false,
	},
});
