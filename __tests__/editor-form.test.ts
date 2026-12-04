import { canEditSong, changedFields, cleanDraftOverrides, isApiArtUrl, isSavableArtUrl, overridesToSend } from '../app/lib/editor-form'
import type { Properties } from '../app/lib/data'

const SAVED = {
    trackName: 'Dreams', artistName: 'Fleetwood Mac', collectionName: 'Rumours', collectionArtistName: 'Fleetwood Mac',
    artworkUrl100: 'https://is1-ssl.mzstatic.com/a/100x100bb.jpg', primaryGenreName: 'Rock',
    trackNumber: 2, trackCount: 11, discNumber: 1, discCount: 1, releaseDate: '1977', releaseDateKey: '', collectionId: '',
} as Properties

const changed = (patch: Partial<Properties>, artwork: Parameters<typeof changedFields>[1] = null) =>
    [...changedFields({ ...SAVED, ...patch }, artwork, SAVED)].sort()

describe('changedFields', () => {
    test('nothing changed', () => {
        expect(changed({})).toEqual([])
    })
    test('names each changed field', () => {
        expect(changed({ trackName: 'x', artistName: 'y', primaryGenreName: 'Pop', releaseDate: '1978' }))
            .toEqual(['artistName', 'releaseDate', 'genre', 'trackName'].sort())
    })
    test('album covers its name and artist; track and disc cover number and count', () => {
        expect(changed({ collectionName: 'Tusk' })).toEqual(['album'])
        expect(changed({ collectionArtistName: 'Various' })).toEqual(['album'])
        expect(changed({ trackCount: 12 })).toEqual(['track'])
        expect(changed({ discNumber: 2 })).toEqual(['disc'])
    })
    test('a missing value equals an empty field', () => {
        const saved = { ...SAVED, discNumber: undefined as unknown as number, releaseDate: undefined as unknown as string }
        expect([...changedFields({ ...saved, discNumber: 0, releaseDate: '' }, null, saved)]).toEqual([])
    })
    test('chosen artwork or a new artwork URL is changed artwork', () => {
        expect(changed({}, { source: 'staged', value: 'abc' })).toEqual(['artwork'])
        expect(changed({ artworkUrl100: 'https://example.com/b.jpg' })).toEqual(['artwork'])
    })
    test('an address that will not be saved is not changed artwork', () => {
        expect(changed({ artworkUrl100: 'http://example.com/b.jpg' })).toEqual([])
    })
})

describe('artwork addresses', () => {
    test('API art addresses', () => {
        expect(isApiArtUrl('/v1/songs/a/artwork')).toBe(true)
        expect(isApiArtUrl('http://localhost:8000/v1/songs/a/artwork')).toBe(true)
        expect(isApiArtUrl(SAVED.artworkUrl100)).toBe(false)
        expect(isApiArtUrl('')).toBe(false)
    })
    test('only https addresses are saved', () => {
        expect(isSavableArtUrl('https://example.com/a.jpg')).toBe(true)
        for (const bad of ['http://example.com/a.jpg', 'https:', 'https://', 'example.com/a.jpg', 'h', '/v1/songs/a/artwork', 'https://h/v1/songs/a/artwork'])
            expect(isSavableArtUrl(bad)).toBe(false)
    })
    test('an old draft with the API art address keeps the saved one', () => {
        expect(cleanDraftOverrides({ ...SAVED, trackName: 'x', artworkUrl100: '/v1/songs/a/artwork' }, SAVED))
            .toEqual({ ...SAVED, trackName: 'x' })
    })
    test('what is sent drops an address the API would refuse, and keeps a pasted or cleared one', () => {
        expect(overridesToSend({ ...SAVED, artworkUrl100: 'http://x/a.jpg' }, SAVED)?.artworkUrl100).toBe(SAVED.artworkUrl100)
        expect(overridesToSend({ ...SAVED, artworkUrl100: 'https://x.com/a.jpg' }, SAVED)?.artworkUrl100).toBe('https://x.com/a.jpg')
        expect(overridesToSend({ ...SAVED, artworkUrl100: '' }, SAVED)?.artworkUrl100).toBe('')
        expect(overridesToSend(null, SAVED)).toBeNull()
    })
})

test('public songs and your own can be edited, another user\'s private song cannot', () => {
    expect(canEditSong(null, 'me')).toBe(true)
    expect(canEditSong('me', 'me')).toBe(true)
    expect(canEditSong('them', 'me')).toBe(false)
    // Who you are is not known yet: the server still decides.
    expect(canEditSong('them', '')).toBe(true)
})
