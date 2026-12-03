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

    it('says how long the album is, then what is yours and on songbird', () => {
        expect(row(2, 9, 11)).toEqual({ total: '11 songs', counts: '2 in your library · 9 on songbird' })
    })

    it('drops "in your library" when you have none', () => {
        expect(row(0, 9, 11).counts).toBe('9 on songbird')
    })

    it('ticks only a whole album', () => {
        expect(row(11, 11, 11)).toEqual({ total: '11 songs', counts: '✓ all in your library' })
        expect(row(10, 11, 11).counts).toBe('10 in your library · 11 on songbird')
        expect(row(1, 1, 1)).toEqual({ total: '1 song', counts: '✓ all in your library' })
    })

    it('says when songbird has none of it', () => {
        expect(row(0, 0, 11)).toEqual({ total: '11 songs', counts: 'none on songbird yet' })
    })

    it('invents no total, and so no tick, without a track count', () => {
        expect(row(1, 1, null)).toEqual({ total: null, counts: '1 in your library · 1 on songbird' })
        expect(row(0, 4, null)).toEqual({ total: null, counts: '4 on songbird' })
    })

    it('takes the larger total when songbird has more than the album says', () => {
        expect(row(0, 12, 10)).toEqual({ total: '12 songs', counts: '12 on songbird' })
    })

    it('copes with nothing at all', () => {
        expect(row(0, 0, null)).toEqual({ total: null, counts: 'none on songbird yet' })
    })
})
