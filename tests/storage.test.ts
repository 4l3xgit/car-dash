import { describe, expect, it } from 'vitest'
import { CURRENT_VERSION, defaultDocument, loadDocument, saveDocument } from '../src/storage/document'
import { FakeStorage } from '../src/testing/fakes'

describe('saved settings document', () => {
  it('starts with defaults when nothing is saved', () => {
    const doc = loadDocument(new FakeStorage())

    expect(doc).toEqual(defaultDocument())
    expect(doc.version).toBe(CURRENT_VERSION)
    expect(doc.theme).toBe('auto')
    expect(doc.trip).toEqual({ state: 'waiting' })
  })

  it('round-trips what was saved', () => {
    const storage = new FakeStorage()
    const doc = { ...defaultDocument(), theme: 'night' as const, playlists: [{ name: 'Drive', id: 'abc' }] }

    saveDocument(storage, doc)

    expect(loadDocument(storage)).toEqual(doc)
    expect(storage.document()).toEqual(doc)
  })

  it('fills in fields missing from an older save', () => {
    const storage = new FakeStorage()
    storage.raw = JSON.stringify({ version: 1, theme: 'day' })

    expect(loadDocument(storage)).toEqual({ ...defaultDocument(), theme: 'day' })
  })

  it.each([
    ['corrupt JSON', '{nope'],
    ['not an object', '42'],
    ['a list', '[]'],
    ['no version', '{"theme":"night"}'],
    ['a version from the future', JSON.stringify({ version: CURRENT_VERSION + 1, theme: 'night' })],
  ])('falls back to defaults for %s', (_name, raw) => {
    const storage = new FakeStorage()
    storage.raw = raw

    expect(loadDocument(storage)).toEqual(defaultDocument())
  })
})
