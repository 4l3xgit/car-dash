import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatTime } from '../src/format'
import { FakeClock, FakeScreen, FakeStorage } from '../src/testing/fakes'
import { makeForecast } from '../src/testing/forecast'
import { renderApp } from '../src/testing/renderApp'

const MIN = 60_000
const here = { lat: 53.74, lng: -0.33 }

/** Render the app at a known position and answer its first weather request. */
async function appWithWeather(options: Parameters<typeof makeForecast>[1] = {}) {
  const app = renderApp()
  app.services.location.emitFix(here)
  await app.services.weather.resolveNext(makeForecast(app.services.clock.now(), options))
  return app
}

const tile = () => screen.getByRole('region', { name: 'Weather' })

describe('weather tile', () => {
  it('shows the temperature, the conditions and the next two hours', async () => {
    await appWithWeather({
      temperatureC: 14.4,
      weatherCode: 2,
      nextHours: [
        { temperatureC: 15.2, weatherCode: 61 },
        { temperatureC: 12.6, weatherCode: 71 },
        { temperatureC: 9, weatherCode: 0 },
      ],
    })

    expect(within(tile()).getByText('14°C')).toBeInTheDocument()
    expect(within(tile()).getByText('Partly cloudy')).toBeInTheDocument()
    const slots = within(screen.getByRole('list', { name: 'Next 2 hours' })).getAllByRole('listitem')
    expect(slots).toHaveLength(2)
    expect(slots[0]).toHaveTextContent('09:00')
    expect(within(slots[0]!).getByRole('img', { name: 'Slight rain' })).toBeInTheDocument()
    expect(slots[0]).toHaveTextContent('15°')
    expect(slots[1]).toHaveTextContent('10:00')
    expect(within(slots[1]!).getByRole('img', { name: 'Slight snowfall' })).toBeInTheDocument()
    expect(slots[1]).toHaveTextContent('13°')
  })

  it('asks for the forecast of where the car is', async () => {
    const { services } = await appWithWeather()

    expect(services.weather.calls).toEqual([[53.74, -0.33]])
  })

  describe('rain warning', () => {
    it('says when rain first shows up in the next 2 hours', async () => {
      await appWithWeather({ precipitationAt: { 40: 0.6, 45: 1 } })

      expect(within(tile()).getByText('Rain in 40 min')).toBeInTheDocument()
    })

    it('rounds the wait to 5 minutes', async () => {
      await appWithWeather({ precipitationAt: { 43: 0.6 } })

      expect(within(tile()).getByText('Rain in 45 min')).toBeInTheDocument()
    })

    it('says "Raining now" when the current slot is wet', async () => {
      await appWithWeather({ precipitationAt: { 0: 0.4, 30: 1 } })

      expect(within(tile()).getByText('Raining now')).toBeInTheDocument()
      expect(within(tile()).queryByText(/Rain in/)).not.toBeInTheDocument()
    })

    it('shows no warning when it stays dry for 2 hours', async () => {
      await appWithWeather()

      expect(within(tile()).queryByText(/Rain/)).not.toBeInTheDocument()
    })

    it('ignores a trace of drizzle and rain later than 2 hours', async () => {
      await appWithWeather({ precipitationAt: { 15: 0.05, 135: 2 } })

      expect(within(tile()).queryByText(/Rain/)).not.toBeInTheDocument()
    })
  })

  describe('refreshing', () => {
    it('fetches again 15 minutes later', async () => {
      const { services } = await appWithWeather()
      expect(services.weather.calls).toHaveLength(1)

      await services.clock.advanceAsync(14 * MIN)
      expect(services.weather.calls).toHaveLength(1)

      await services.clock.advanceAsync(1 * MIN)
      expect(services.weather.calls).toHaveLength(2)
      await services.weather.resolveNext(makeForecast(services.clock.now(), { temperatureC: 20 }))
      expect(within(tile()).getByText('20°C')).toBeInTheDocument()

      await services.clock.advanceAsync(15 * MIN)
      expect(services.weather.calls).toHaveLength(3)
    })

    it('moves the rain warning along as time passes without a new fetch', async () => {
      const { services } = await appWithWeather({ precipitationAt: { 40: 1 } })

      await services.clock.advanceAsync(10 * MIN)

      expect(within(tile()).getByText('Rain in 30 min')).toBeInTheDocument()
    })

    it('does not fetch while the app is off screen, and does when it is back with old data', async () => {
      const { services } = await appWithWeather()

      services.screen.setVisible(false)
      await services.clock.advanceAsync(20 * MIN)
      expect(services.weather.calls).toHaveLength(1)

      services.screen.setVisible(true)
      expect(services.weather.calls).toHaveLength(2)
    })

    it('does not fetch when it is back on screen and the data is still fresh', async () => {
      const { services } = await appWithWeather()

      services.screen.setVisible(false)
      await services.clock.advanceAsync(10 * MIN)
      services.screen.setVisible(true)

      expect(services.weather.calls).toHaveLength(1)
    })

    it('starts hidden without fetching, and fetches when first shown', async () => {
      const screenFake = new FakeScreen()
      screenFake.setVisible(false)
      const { services } = renderApp({ screen: screenFake })
      services.location.emitFix(here)
      expect(services.weather.calls).toHaveLength(0)

      services.screen.setVisible(true)

      expect(services.weather.calls).toHaveLength(1)
    })

    it('fetches on start when the saved result is older than 15 minutes', async () => {
      const clock = new FakeClock()
      const storage = new FakeStorage().seed({
        lastPosition: here,
        lastWeather: { fetchedAt: clock.now() - 16 * MIN, forecast: makeForecast(clock.now() - 16 * MIN) },
      })

      const { services } = renderApp({ clock, storage })

      expect(services.weather.calls).toEqual([[53.74, -0.33]])
    })

    it('does not fetch on start when the saved result is fresh, and does when it ages', async () => {
      const clock = new FakeClock()
      const storage = new FakeStorage().seed({
        lastPosition: here,
        lastWeather: { fetchedAt: clock.now() - 10 * MIN, forecast: makeForecast(clock.now() - 10 * MIN) },
      })

      const { services } = renderApp({ clock, storage })
      expect(services.weather.calls).toHaveLength(0)

      await services.clock.advanceAsync(5 * MIN)
      expect(services.weather.calls).toHaveLength(1)
    })

    it('saves the result so the next session can show it', async () => {
      const { services } = await appWithWeather({ temperatureC: 9 })

      expect(services.storage.document().lastWeather).toMatchObject({
        fetchedAt: services.clock.now(),
        forecast: { current: { temperatureC: 9 } },
      })
    })
  })

  describe('when the fetch fails', () => {
    it('keeps showing the last result with the time it was updated', async () => {
      const { services } = await appWithWeather({ temperatureC: 11 })
      const updated = formatTime(services.clock.now())

      await services.clock.advanceAsync(15 * MIN)
      await services.weather.rejectNext()

      expect(within(tile()).getByText('11°C')).toBeInTheDocument()
      expect(within(tile()).getByText(`updated ${updated}`)).toBeInTheDocument()
    })

    it('shows the saved result of an earlier session with its update time', async () => {
      const clock = new FakeClock()
      const fetchedAt = clock.now() - 40 * MIN
      const storage = new FakeStorage().seed({
        lastPosition: here,
        lastWeather: { fetchedAt, forecast: makeForecast(fetchedAt, { temperatureC: 7 }) },
      })
      const { services } = renderApp({ clock, storage })

      await services.weather.rejectNext()

      expect(within(tile()).getByText('7°C')).toBeInTheDocument()
      expect(within(tile()).getByText('updated 07:50')).toBeInTheDocument()
    })

    it('tries again 15 minutes later and drops the note on success', async () => {
      const { services } = await appWithWeather()
      await services.clock.advanceAsync(15 * MIN)
      await services.weather.rejectNext()
      expect(services.weather.calls).toHaveLength(2)

      await services.clock.advanceAsync(14 * MIN)
      expect(services.weather.calls).toHaveLength(2)
      await services.clock.advanceAsync(1 * MIN)
      expect(services.weather.calls).toHaveLength(3)
      await services.weather.resolveNext(makeForecast(services.clock.now()))

      expect(within(tile()).queryByText(/updated/)).not.toBeInTheDocument()
    })

    it('says weather is unavailable when nothing was ever saved', async () => {
      const { services } = renderApp()
      services.location.emitFix(here)

      await services.weather.rejectNext()

      expect(within(tile()).getByText('Weather unavailable')).toBeInTheDocument()
    })
  })

  describe('without a position', () => {
    it('waits for a fix and asks nothing until there is one', () => {
      const { services } = renderApp()

      expect(within(tile()).getByText('Waiting for location…')).toBeInTheDocument()
      expect(services.weather.calls).toHaveLength(0)
    })

    it('fetches as soon as the first fix arrives', () => {
      const { services } = renderApp()

      services.location.emitFix(here)

      expect(services.weather.calls).toHaveLength(1)
      expect(within(tile()).getByText('Loading weather…')).toBeInTheDocument()
    })

    it('uses the last saved position until there is a fix', () => {
      const storage = new FakeStorage().seed({ lastPosition: { lat: 48.85, lng: 2.35 } })

      const { services } = renderApp({ storage })

      expect(services.weather.calls).toEqual([[48.85, 2.35]])
    })

    it('shows a short message instead of weather when permission is denied', async () => {
      const { services } = await appWithWeather()

      services.location.deny()

      expect(within(tile()).getByText('Weather needs your location')).toBeInTheDocument()
      expect(within(tile()).queryByText('14°C')).not.toBeInTheDocument()
    })

    it('does not fetch when permission is denied, even with a saved position', async () => {
      const clock = new FakeClock()
      const storage = new FakeStorage().seed({
        lastPosition: here,
        lastWeather: { fetchedAt: clock.now(), forecast: makeForecast(clock.now()) },
      })
      const { services } = renderApp({ clock, storage })
      services.location.deny()

      await services.clock.advanceAsync(30 * MIN)

      expect(services.weather.calls).toHaveLength(0)
      expect(within(tile()).getByText('Weather needs your location')).toBeInTheDocument()
    })
  })
})
