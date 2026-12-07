# car-dash

A car dashboard web app (PWA) for an iPhone in a car mount, later an Android tablet. Three swipeable pages (Dashboard, Navigate, Music), dark and high-contrast, landscape-first (portrait and tablet sizes also work). Hosted on GitHub Pages at <https://4l3xgit.github.io/car-dash/>. No backend; all data stays on the device.

Spec and tickets: GitHub Issues on this repo (spec is #1).

## Run, test, build

Needs Node 22+.

```sh
npm install
npm run dev         # dev server at http://localhost:5173/car-dash/
npm run typecheck
npm test            # vitest run
npm run build       # production build into dist/
npm run preview     # serve dist/ at http://localhost:4173/car-dash/
npm run icons       # regenerate Home Screen icons (needs python3 + Pillow)
```

## How it is built

The app receives one `Services` object (Clock, Location, Weather, Geocoder, Spotify, Storage, Opener, Screen) and touches the outside world only through it. Tests render the whole app with in-memory fakes of those services and assert on what is on screen. See `src/services/types.ts`, `src/testing/` and `tests/`.

## Deploy

Every push to `main` runs typecheck, tests and build in GitHub Actions (`.github/workflows/ci.yml`) and, if they pass, deploys `dist/` to GitHub Pages under `/car-dash/`. Pull requests run the checks only.

**One-time step (repo owner):** in the repository on GitHub go to Settings, Pages, and set Source to **GitHub Actions**. Until this is done the deploy job fails.

## Install on iPhone and check it

1. Open <https://4l3xgit.github.io/car-dash/> in Safari.
2. Share, Add to Home Screen. Open it from the new icon: it should be full-screen with no browser bars.
3. Open it once with signal, then switch on airplane mode and reopen it. It should still open.
4. After a new deploy, open the app with signal. It downloads the new version in the background, then switches to it and reloads itself within a few seconds, so don't open it mid-drive expecting a pause. Without signal it just keeps running the version it has and tries again the next time it opens.
