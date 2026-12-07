import type { Services } from '../types'
import { realClock } from './clock'
import { realLocation } from './location'
import { realScreen } from './screen'
import { realStorage } from './storage'
import { stubGeocoder, stubOpener, stubSpotify, stubWeather } from './stubs'

/** The Services the installed app runs with. Replace a stub here when its ticket lands. */
export function createRealServices(): Services {
  return {
    clock: realClock,
    storage: realStorage,
    location: realLocation,
    weather: stubWeather,
    geocoder: stubGeocoder,
    spotify: stubSpotify,
    opener: stubOpener,
    screen: realScreen,
  }
}
