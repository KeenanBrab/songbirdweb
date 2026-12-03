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
 * An album row's words and bar: how much of it is in your library, how much more
 * is on songbird, and what songbird lacks. The bar's parts are fractions of the
 * whole.
 */
export function albumRow({ inLibrary, onSongbird, trackCount }: AlbumCounts) {
    const total = Math.max(trackCount ?? 0, onSongbird)
    const mine = Math.min(inLibrary, total)
    let parts: (string | false)[]
    if (onSongbird === 0) parts = ['not on songbird yet', total > 0 && songs(total)]
    else if (!trackCount) parts = [mine > 0 && `${mine} in library`, songs(total)]
    else if (mine === total) parts = ['✓ in library', songs(total)]
    else parts = [mine > 0 && `${mine} in library`, `${onSongbird} on songbird`, songs(total)]
    const share = (n: number) => (total ? n / total : 0)
    return {
        text: parts.filter(Boolean).join(' · '),
        bar: {
            library: share(mine),
            songbird: share(onSongbird - mine),
            missing: total ? share(total - onSongbird) : 1,
        },
    }
}
