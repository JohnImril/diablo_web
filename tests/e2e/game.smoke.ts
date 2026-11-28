import { expect, test, type Page } from "@playwright/test";

declare global {
	interface Window {
		smoke: { keyboard: boolean; town: boolean; frames: number; errors: string[] };
	}
}

async function pixels(page: Page) {
	return page
		.locator("canvas[aria-label='Diablo game']")
		.evaluate((canvas: HTMLCanvasElement) =>
			Array.from(canvas.getContext("2d")!.getImageData(0, 0, 640, 352).data)
		);
}

// Match the static roof, away from the hero, cursor, water and HUD. Camera translation
// proves walking; a changing frame alone also passes for an idle hero or animated menu.
function roofShift(before: number[], after: number[]) {
	for (let dy = -80; dy <= 80; dy += 16) {
		for (let dx = -96; dx <= 128; dx += 32) {
			if (Math.abs(dx) + Math.abs(dy) < 64) continue;
			let matches = 0;
			let samples = 0;
			for (let y = 100; y < 148; y += 2) {
				for (let x = 100; x < 164; x += 2) {
					const a = (y * 640 + x) * 4;
					const b = ((y + dy) * 640 + x + dx) * 4;
					if (before[a] === after[b] && before[a + 1] === after[b + 1] && before[a + 2] === after[b + 2])
						matches++;
					samples++;
				}
			}
			if (matches / samples > 0.95) return { dx, dy };
		}
	}
	return null;
}

test("demo starts and the hero walks in Tristram", async ({ page }, testInfo) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});
	await page.addInitScript(() => {
		// Gameplay checks must never capture the user's desktop input, even when
		// headless Chromium reports screen dimensions equal to the viewport.
		Object.defineProperty(Element.prototype, "requestPointerLock", {
			value: () => Promise.reject(new DOMException("Disabled in smoke tests", "NotAllowedError")),
			configurable: false,
			writable: false,
		});
		Object.defineProperty(Element.prototype, "requestFullscreen", {
			value: () => Promise.reject(new DOMException("Disabled in smoke tests", "NotAllowedError")),
			configurable: false,
			writable: false,
		});
		window.smoke = { keyboard: false, town: false, frames: 0, errors: [] };
		const NativeWorker = window.Worker;
		window.Worker = class extends NativeWorker {
			constructor(url: string | URL, options?: WorkerOptions) {
				super(url, options);
				this.addEventListener("message", ({ data }) => {
					if (data.action === "keyboard") window.smoke.keyboard = data.rect !== null;
					if (data.action === "render") {
						window.smoke.frames++;
						if (data.batch.belt) window.smoke.town = true;
					}
					if (data.action === "error" || data.action === "failed") window.smoke.errors.push(data.error);
				});
			}
		};
	});
	await page.goto("./");
	await page.getByRole("button", { name: "Play Free Demo" }).click();
	await expect(page.locator(".app--started")).toBeVisible({ timeout: 60_000 });
	// Skip intros, select Single Player and Warrior, stopping at the name prompt.
	await expect(async () => {
		if (await page.evaluate(() => window.smoke.keyboard)) return;
		await page.keyboard.press("Enter");
		await expect.poll(() => page.evaluate(() => window.smoke.keyboard), { timeout: 500 }).toBe(true);
	}).toPass({ timeout: 20_000, intervals: [300] });
	await page.keyboard.type("SmokeHero");
	await page.keyboard.press("Enter");
	await expect.poll(() => page.evaluate(() => window.smoke.town), { timeout: 30_000 }).toBe(true);
	await page.mouse.move(0, 0);
	const before = await pixels(page);
	const frames = await page.evaluate(() => window.smoke.frames);
	// Negative control: idle animation must not satisfy the walking assertion.
	await expect.poll(() => page.evaluate(() => window.smoke.frames)).toBeGreaterThan(frames + 10);
	expect(roofShift(before, await pixels(page))).toBeNull();
	await testInfo.attach("before-walking", { body: await page.screenshot(), contentType: "image/png" });
	const canvas = page.locator("canvas[aria-label='Diablo game']");
	const bounds = await canvas.boundingBox();
	expect(bounds).not.toBeNull();
	await page.mouse.click(bounds!.x + (224 / 640) * bounds!.width, bounds!.y + (240 / 480) * bounds!.height);
	await page.mouse.move(0, 0);
	await expect.poll(async () => roofShift(before, await pixels(page)), { timeout: 10_000 }).not.toBeNull();
	await testInfo.attach("after-walking", { body: await page.screenshot(), contentType: "image/png" });
	await expect(page.locator(".app--started")).toBeVisible();
	expect(await page.evaluate(() => document.pointerLockElement)).toBeNull();
	expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
	expect(await page.evaluate(() => window.smoke.errors)).toEqual([]);
	expect(errors).toEqual([]);
});
