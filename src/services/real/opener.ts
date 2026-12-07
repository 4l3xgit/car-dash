import type { Opener } from '../types'

/**
 * Opens an external link (Waze, Spotify).
 *
 * Navigates the window itself instead of `window.open`: from an installed
 * (standalone) iOS web app, a plain navigation to a universal link such as
 * https://waze.com/ul hands it over to the Waze app, while `window.open`
 * opens an in-app browser sheet instead. Called straight from a tap.
 */
export const realOpener: Opener = {
  open(url) {
    window.location.assign(url)
  },
}
