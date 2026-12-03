import { nextLimit, canShowMore, canShowMoreItunes, albumRow, SHOW_MORE_STEP, ITUNES_MAX } from '../app/lib/show-more'

describe('show more', () => {
    it('raises the limit by 10 per tap', () => {
        expect(SHOW_MORE_STEP).toBe(10)
        expect(nextLimit(10, 200)).toBe(20)
        expect(nextLimit(6, 200)).toBe(16)
    })

    it('stops at the maximum (iTunes: 200)', () => {
        expect(ITUNES_MAX).toBe(200)
        expect(nextLimit(195, 200)).toBe(200)
        expect(nextLimit(200, 200)).toBe(200)
    })

    it('offers more only when a full page came back and the cap is not reached', () => {
        expect(canShowMore(10, 10, 200)).toBe(true)
        expect(canShowMore(7, 10, 200)).toBe(false)
        expect(canShowMore(200, 200, 200)).toBe(false)
        expect(canShowMore(0, 10, 200)).toBe(false)
    })
})

describe('iTunes show more', () => {
    // iTunes drops a few non-song rows from a page, so a short page still had more.
    it('stays while the last step added rows', () => {
        expect(canShowMoreItunes(10, 10, 200)).toBe(true)
        expect(canShowMoreItunes(19, 20, 200)).toBe(true)
        expect(canShowMoreItunes(10, 20, 200)).toBe(false)
        expect(canShowMoreItunes(0, 10, 200)).toBe(false)
        expect(canShowMoreItunes(198, 200, 200)).toBe(false)
    })
})

describe('album row', () => {
    const row = (inLibrary: number, onSongbird: number, trackCount: number | null) => albumRow({ inLibrary, onSongbird, trackCount })

    it('says what is yours, on songbird and on the album', () => {
        expect(row(2, 9, 11).text).toBe('2 in library · 9 on songbird · 11 songs')
        expect(row(2, 8, 16).bar).toEqual({ library: 0.125, songbird: 0.375, missing: 0.5 })
    })

    it('drops "in library" when you have none', () => {
        expect(row(0, 9, 11).text).toBe('9 on songbird · 11 songs')
    })

    it('ticks only a whole album', () => {
        expect(row(11, 11, 11).text).toBe('✓ in library · 11 songs')
        expect(row(10, 11, 11).text).toBe('10 in library · 11 on songbird · 11 songs')
        expect(row(1, 1, 1).text).toBe('✓ in library · 1 song')
    })

    it('says when songbird has none of it', () => {
        expect(row(0, 0, 11)).toEqual({ text: 'not on songbird yet · 11 songs', bar: { library: 0, songbird: 0, missing: 1 } })
    })

    it('invents no total, and so no tick, without a track count', () => {
        expect(row(2, 9, null).text).toBe('2 in library · 9 songs')
        expect(row(4, 4, null).text).toBe('4 in library · 4 songs')
        expect(row(0, 1, null).text).toBe('1 song')
        expect(row(1, 4, null).bar).toEqual({ library: 0.25, songbird: 0.75, missing: 0 })
    })

    it('takes the larger total when songbird has more than the album says', () => {
        expect(row(0, 12, 10)).toEqual({ text: '12 on songbird · 12 songs', bar: { library: 0, songbird: 1, missing: 0 } })
    })

    it('copes with nothing at all', () => {
        expect(row(0, 0, null)).toEqual({ text: 'not on songbird yet', bar: { library: 0, songbird: 0, missing: 1 } })
    })
})
