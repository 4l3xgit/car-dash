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

## Spotify check (issue #9)

A throwaway page, `public/spotify-check.html`, tests whether a new Spotify Development Mode app can use the player endpoints. It is deployed next to the app but is not part of it (not in the service-worker precache).

1. At <https://developer.spotify.com/dashboard> (logged in as the owner, with Premium active) create an app. Add **both** redirect URIs, exactly as written:
   - `https://4l3xgit.github.io/car-dash/`
   - `https://4l3xgit.github.io/car-dash/spotify-check.html`
   Tick "Web API". Copy the Client ID (public with PKCE; no secret is used).
2. On the iPhone, open the Spotify app and start playing something, so there is an active device.
3. Open <https://4l3xgit.github.io/car-dash/spotify-check.html> in Safari, with signal. If it shows the dashboard instead, an older service worker (from before this page existed) answered: wait a few seconds for it to update and reload itself, or reload the page.
4. Paste the Client ID, tap Connect, approve. Paste a playlist link in the playlist field.
5. Tap each button once: Get playback state, Get currently playing, Devices, Play playlist, Pause, Resume, Next, Previous.
6. Tap Copy results and paste the text into issue #9 with the go or no-go decision.
