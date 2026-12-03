import { albumDetail, sameAlbum } from '../app/components/album-picker'
import type { AlbumResult } from '../app/lib/data'

const album = (song_count: number, provider: string | null): AlbumResult =>
    ({ id: 'a', name: 'The Dark Side of the Moon', artist: 'Pink Floyd', track_count: 10, in_library_count: 0, song_count, provider })

test('same-named albums show their artist, song count and whether they came from iTunes', () => {
    expect(albumDetail(album(8, 'itunes'))).toBe('Pink Floyd · 8 songs · iTunes')
    expect(albumDetail(album(1, null))).toBe('Pink Floyd · 1 song')
})

describe('sameAlbum', () => {
    const results = [{ name: 'Rumours' }, { name: 'Tusk' }]

    it("takes the server's answer, even over an exact name", () => {
        expect(sameAlbum({ name: 'RUMOURS.' }, results, 'Rumours')).toEqual({ name: 'RUMOURS.' })
        expect(sameAlbum(null, results, 'Rumours')).toBeNull()
    })

    it('falls back to the exact name, case aside, when an older API sends no answer', () => {
        expect(sameAlbum(undefined, results, 'rumours')).toEqual({ name: 'Rumours' })
        expect(sameAlbum(undefined, results, 'Rumours.')).toBeNull()
    })
})
