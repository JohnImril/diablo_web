export class StorageOwnershipConflictError extends Error {
	constructor() {
		super(
			"The game is already open in another tab or app window. Close other Diablo Web tabs or windows, including the installed app, then try again."
		);
		this.name = "StorageOwnershipConflictError";
	}
}

export class WebLocksUnavailableError extends Error {
	constructor() {
		super(
			globalThis.isSecureContext === false
				? "Open the game over HTTPS, or on localhost if you run it on your computer. Web Locks require a secure connection to protect your saves."
				: "This window does not provide Web Locks, which keep two tabs from overwriting the same save. Try a regular window in the browser profile where you play, or use a browser that supports Web Locks. Existing saves stay in their original profile."
		);
		this.name = "WebLocksUnavailableError";
	}
}

/** Hold ownership before reading snapshots, migrations, or writing any files.
 * A write-only mutex is insufficient: another engine can still write a stale snapshot.
 * Never release on blur/pagehide or runtime stop: cached engines and pending retries
 * can still use this filesystem. The browser releases ownership when the document dies.
 */
export function withStorageOwnership<T>(initialize: () => Promise<T>): Promise<T> {
	if (!globalThis.navigator?.locks) {
		return Promise.reject(new WebLocksUnavailableError());
	}
	return new Promise<T>((resolve, reject) => {
		void navigator.locks
			.request("diablo_fs:session", { mode: "exclusive", ifAvailable: true }, async (lock) => {
				if (!lock) throw new StorageOwnershipConflictError();
				const value = await initialize();
				resolve(value);
				await new Promise<void>(() => {});
			})
			.catch(reject);
	});
}
