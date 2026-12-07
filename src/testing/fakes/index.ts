import type { Services } from '../../services/types'
import { FakeClock } from './clock'
import { FakeGeocoder } from './geocoder'
import { FakeLocation } from './location'
import { FakeOpener } from './opener'
import { FakeScreen } from './screen'
import { FakeSpotify } from './spotify'
import { FakeStorage } from './storage'
import { FakeWeather } from './weather'

export { FakeClock, FakeGeocoder, FakeLocation, FakeOpener, FakeScreen, FakeSpotify, FakeStorage, FakeWeather }

/** One fake per adapter. Passing it where `Services` is expected just works. */
export interface FakeServices extends Services {
  clock: FakeClock
  location: FakeLocation
  weather: FakeWeather
  geocoder: FakeGeocoder
  spotify: FakeSpotify
  storage: FakeStorage
  opener: FakeOpener
  screen: FakeScreen
}

export function createFakeServices(overrides: Partial<FakeServices> = {}): FakeServices {
  return {
    clock: new FakeClock(),
    location: new FakeLocation(),
    weather: new FakeWeather(),
    geocoder: new FakeGeocoder(),
    spotify: new FakeSpotify(),
    storage: new FakeStorage(),
    opener: new FakeOpener(),
    screen: new FakeScreen(),
    ...overrides,
  }
}
