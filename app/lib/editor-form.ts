// The editor's form compared with the song as last saved. Pure.
import type { ArtworkChoice, Properties } from './data'

export type EditorField = 'trackName' | 'artistName' | 'album' | 'genre' | 'releaseDate' | 'track' | 'disc' | 'artwork'

const FIELD_KEYS: [EditorField, (keyof Properties)[]][] = [
    ['trackName', ['trackName']],
    ['artistName', ['artistName']],
    ['album', ['collectionName', 'collectionArtistName']],
    ['genre', ['primaryGenreName']],
    ['releaseDate', ['releaseDate']],
    ['track', ['trackNumber', 'trackCount']],
    ['disc', ['discNumber', 'discCount']],
]

/** The API's own art address, as older drafts hold it: it means "the art the song already has". */
export function isApiArtUrl(url: string | null | undefined): boolean {
    if (!url) return false
    const absolute = /^[a-z][a-z0-9+.-]*:\/\/[^/]*(\/[^?#]*)?/i.exec(url)
    return absolute ? (absolute[1] ?? '').startsWith('/v1/') : url.startsWith('/v1/')
}

/** An address the API will fetch art from. */
export function isSavableArtUrl(url: string): boolean {
    return /^https:\/\/[^/\s]+/i.test(url) && !isApiArtUrl(url)
}

/** A loaded draft's overrides, without an API art address standing in for new art. */
export function cleanDraftOverrides(overrides: Properties, saved: Properties): Properties {
    return isApiArtUrl(overrides.artworkUrl100) ? { ...overrides, artworkUrl100: saved.artworkUrl100 } : overrides
}

/** The overrides to send: a half-typed or unusable art address would have the API refuse the whole request. */
export function overridesToSend(overrides: Properties | null, saved: Properties): Properties | null {
    if (!overrides) return null
    const url = overrides.artworkUrl100
    if (!url || url === saved.artworkUrl100 || isSavableArtUrl(url)) return overrides
    return { ...overrides, artworkUrl100: saved.artworkUrl100 }
}

// A field never filled in, an emptied text box and an emptied number box are the same.
const value = (v: unknown) => (v === undefined || v === null || v === 0 ? '' : v)

export function changedFields(current: Properties, artwork: ArtworkChoice | null, saved: Properties): Set<EditorField> {
    const out = new Set<EditorField>()
    for (const [field, keys] of FIELD_KEYS) {
        if (keys.some(k => value(current[k]) !== value(saved[k]))) out.add(field)
    }
    const url = current.artworkUrl100
    if (artwork || (url !== saved.artworkUrl100 && !!url && isSavableArtUrl(url))) out.add('artwork')
    return out
}

/** The API edits public songs and your own; another user's private song only plays. */
export function canEditSong(ownerId: string | null | undefined, userId: string): boolean {
    return !ownerId || !userId || ownerId === userId
}
