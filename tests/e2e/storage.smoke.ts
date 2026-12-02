import { expect, test } from "@playwright/test";

test("missing Web Locks shows recovery guidance before opening saves", async ({ page, context }) => {
	await page.addInitScript(() => {
		if (!sessionStorage.getItem("restore-web-locks")) {
			Object.defineProperty(navigator, "locks", { value: undefined });
		}
	});
	await page.goto("./");
	const notice = page.getByRole("alertdialog", { name: "Save storage unavailable" });
	await expect(notice).toBeVisible();
	await expect(notice).toContainText("Web Locks");
	await expect(notice).not.toContainText("HTTPS");
	await expect(page.getByRole("button", { name: "Play Free Demo" })).toHaveCount(0);
	await expect(page.getByRole("link", { name: "Create an issue on GitHub", includeHidden: true })).toHaveCount(0);
	const databases = await page.evaluate(async () => (await indexedDB.databases()).map((db) => db.name));
	expect(databases).not.toContain("diablo_fs");

	await page.evaluate(() => sessionStorage.setItem("restore-web-locks", "1"));
	await notice.getByRole("button", { name: "Try Again" }).click();
	await expect(page.getByRole("button", { name: "Play Free Demo" })).toBeEnabled();

	const otherTab = await context.newPage();
	await otherTab.goto("./");
	await expect(otherTab.getByRole("alertdialog", { name: "Game already open" })).toBeVisible();
});
