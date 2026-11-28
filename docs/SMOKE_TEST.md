# Browser Smoke Test

The Playwright scenario builds the production client, launches the real shareware game in Chromium,
creates a hero, and checks walking in Tristram by matching the movement of static scenery.
It uses a fresh browser session. Run it manually when changing game startup, input, rendering, or storage;
GitHub Actions does not run it on pull requests.

## Setup

Install the project's npm dependencies first. The test requires `public/spawn.mpq` and a free port 4173.
Install Chromium before the first run and again after updating Playwright:

```bash
npm exec -- playwright install chromium
```

Playwright stores Chromium in its standard user cache. On Linux, use
`npm exec -- playwright install --with-deps chromium` to also install the required system libraries.
See [Playwright browser installation](https://playwright.dev/docs/browsers).

## Run

```bash
npm run test:smoke
```

The command builds the client and starts its own preview server, then stops it when testing finishes.

## Diagnose a Failure

Screenshots and failure traces are saved locally in `test-results/`, which is excluded from Git.
Open a failure trace with:

```bash
npm exec -- playwright show-trace <path-to-trace.zip>
```
