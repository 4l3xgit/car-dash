import { describe, expect, it } from 'vitest'
import { SpotifyError } from '../src/services/types'
import { FakeClock, FakeSpotify, FakeWeather } from '../src/testing/fakes'

// The fakes are test infrastructure every ticket leans on, so their drivers get a few checks of their own.
describe('fake services', () => {
  it('FakeClock fires timers in order as time advances, and honours cancel', () => {
    const clock = new FakeClock(0)
    const log: string[] = []
    clock.after(1500, () => log.push('after'))
    const cancel = clock.every(1000, () => log.push('every'))

    clock.advance(1000)
    expect(log).toEqual(['every'])
    clock.advance(1000)
    expect(log).toEqual(['every', 'after', 'every'])
    cancel()
    clock.advance(5000)
    expect(log).toHaveLength(3)
    expect(clock.now()).toBe(7000)
  })

  it('FakeSpotify records commands and fails the next one on demand', async () => {
    const spotify = new FakeSpotify('connected')
    spotify.failNext('premium-required')

    await expect(spotify.next()).rejects.toMatchObject({ kind: 'premium-required' })
    await expect(spotify.next()).resolves.toBeUndefined()
    await spotify.playPlaylist('abc')
    expect(spotify.commands('playPlaylist')).toEqual([['abc']])
    expect(new SpotifyError('network')).toBeInstanceOf(Error)
  })

  it('FakeWeather answers calls only when the test says so', async () => {
    const weather = new FakeWeather()
    const outcome = weather.forecast(1, 2).then(
      () => 'resolved',
      (e: Error) => e.message,
    )
    expect(weather.calls).toEqual([[1, 2]])
    expect(weather.pendingCount).toBe(1)

    await weather.rejectNext(new Error('offline'))

    expect(await outcome).toBe('offline')
  })
})
