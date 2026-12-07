import type { Services } from '../types'
import { realClock } from './clock'
import { realGeocoder } from './geocoder'
import { realLocation } from './location'
import { realOpener } from './opener'
import { realScreen } from './screen'
import { realStorage } from './storage'
import { createRealSpotify } from './spotify'
import { realWeather } from './weather'

/** The Services the installed app runs with. Replace a stub here when its ticket lands. */
export function createRealServices(): Services {
  return {
    clock: realClock,
    storage: realStorage,
    location: realLocation,
    weather: realWeather,
    geocoder: realGeocoder,
    spotify: createRealSpotify(realStorage),
    opener: realOpener,
    screen: realScreen,
  }
}
