/** "Show more" on search results: each tap asks for 10 more. */
export const SHOW_MORE_STEP = 10
/** iTunes has no offset, only a larger limit, up to 200. */
export const ITUNES_MAX = 200
/** The server's song and album searches take the same cap. */
export const SERVER_MAX = 200

export function nextLimit(limit: number, max: number): number {
    return Math.min(limit + SHOW_MORE_STEP, max)
}

/** A full page came back, so there may be more, unless the cap is reached. */
export function canShowMore(count: number, limit: number, max: number): boolean {
    return count > 0 && count >= limit && limit < max
}

/**
 * iTunes drops a few rows it can't use from a page, so a page a little short of
 * the limit may still have more: offer more while the last step added rows.
 */
export function canShowMoreItunes(count: number, limit: number, max: number): boolean {
    return limit < max && count > limit - SHOW_MORE_STEP
}

export interface AlbumCounts {
    inLibrary: number
    onSongbird: number
    /** The album's own number of tracks, when anything knows it. */
    trackCount: number | null
}

const songs = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`

/**
 * An album row's two lines: how many songs the album has, when known, then how
 * many are in your library and on songbird.
 */
export function albumRow({ inLibrary, onSongbird, trackCount }: AlbumCounts) {
    const total = Math.max(trackCount ?? 0, onSongbird)
    const mine = Math.min(inLibrary, total)
    let counts: string
    if (onSongbird === 0) counts = 'none on songbird yet'
    else if (trackCount && mine === total) counts = '✓ all in your library'
    else counts = [mine > 0 && `${mine} in your library`, `${onSongbird} on songbird`].filter(Boolean).join(' · ')
    // Without a track count, what songbird has says nothing about the album's length.
    return { total: trackCount ? songs(total) : null, counts }
}
