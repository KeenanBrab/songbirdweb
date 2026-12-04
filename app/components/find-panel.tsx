'use client'
import React, { useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { FaMusic, FaTimes } from 'react-icons/fa'
import { ArtImage } from './art-image'
import { buttonClass } from './button'
import { ResultActions, ShowMore } from './server-albums'
import { artworkUrl, fetchPropertiesFromItunes, searchSongbird, songArtworkUrl } from '../lib/data'
import { useDebouncedValue } from '../lib/use-debounce'
import { hitArtwork, isSavableArtUrl, type FindHit } from '../lib/editor-form'

const SONGBIRD_PAGE = 5
const ITUNES_PAGE = 10
const ITUNES_ART = /^https:\/\/([a-z0-9-]+\.)*mzstatic\.com\//i

interface Props {
    /** The song being edited, shown in the songbird results but not usable. */
    songId: string
    initialQuery: string
    onUse: (hit: FindHit, what: 'artwork' | 'all') => void
    onClose: () => void
    disabled?: boolean
}

/**
 * The editor's search for artwork and details. Songbird follows the box as you
 * type; iTunes, Apple's and rate limited, is searched only when asked, as on
 * the download page.
 */
export default function FindPanel({ songId, initialQuery, onUse, onClose, disabled }: Props) {
    const [text, setText] = useState(initialQuery)
    const typed = useDebouncedValue(text.trim())
    /** What iTunes was last searched for; null until asked. */
    const [itunesQuery, setItunesQuery] = useState<string | null>(null)
    const [itunesShown, setItunesShown] = useState(ITUNES_PAGE)

    // Each page asks for one more than it shows, which says whether there is another.
    const songbird = useInfiniteQuery({
        queryKey: ['find', 'songbird', typed],
        queryFn: async ({ pageParam }) => {
            const found = await searchSongbird(typed, SONGBIRD_PAGE + 1, pageParam)
            const hits = found.slice(0, SONGBIRD_PAGE)
                .map((s): FindHit => ({ source: 'songbird', songId: s.uuid, albumId: s.album_id ?? null, artworkCached: s.artwork_cached, artworkVersion: s.artwork_updated_at, properties: s.properties }))
            return { hits, next: found.length > SONGBIRD_PAGE ? pageParam + SONGBIRD_PAGE : undefined }
        },
        initialPageParam: 0,
        getNextPageParam: page => page.next,
        enabled: !!typed,
        placeholderData: keepPreviousData,
        retry: false,
    })
    // One more than is shown, as above; iTunes has no offset, so the limit grows.
    const itunes = useQuery({
        queryKey: ['find', 'itunes', itunesQuery, itunesShown],
        queryFn: async (): Promise<FindHit[]> => {
            const found = await fetchPropertiesFromItunes(itunesQuery!, false, itunesShown + 1)
            if (!found) throw new Error('not signed in')
            return found.map(s => ({ source: 'itunes', properties: s.properties! }))
        },
        enabled: !!itunesQuery,
        placeholderData: keepPreviousData,
        retry: false,
    })

    function searchItunes(e?: React.FormEvent) {
        e?.preventDefault()
        if (!text.trim()) return
        setItunesQuery(text.trim())
        setItunesShown(ITUNES_PAGE)
    }

    const songbirdHits = songbird.data?.pages.flatMap(p => p.hits)
    const itunesHits = itunes.data?.slice(0, itunesShown)
    const askItunes = text.trim() && text.trim() !== itunesQuery && (
        <button type="button" data-testid="find-search-itunes" onClick={() => searchItunes()}
            className={`${buttonClass()} mt-2 min-w-0 truncate`}>
            {`search iTunes for "${text.trim()}"`}
        </button>
    )
    const rows = (hits: FindHit[] | undefined, stale: boolean) =>
        hits?.map((hit, i) => <Row key={hit.source === 'songbird' ? hit.songId : i} hit={hit} onUse={onUse} disabled={disabled || stale}
            self={hit.source === 'songbird' && hit.songId === songId} />)

    return (
        <div data-testid="find-panel" className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 flex flex-col gap-2">
            <form onSubmit={searchItunes} className="flex gap-2 items-center">
                {/* Starts selected: typing replaces the guess. */}
                <input autoFocus onFocus={e => { if (e.target.value === initialQuery) e.target.select() }} aria-label="Search artwork and details" value={text} onChange={e => setText(e.target.value)}
                    className="flex-1 min-w-0 rounded-lg bg-gray-100 dark:bg-gray-900 border border-transparent focus:border-sky-500 px-3 py-1.5 text-base md:text-sm outline-none" />
                <button type="button" onClick={onClose} aria-label="Close search" className="p-2 text-gray-400 hover:text-gray-200 touch-manipulation"><FaTimes size={12} /></button>
            </form>
            <p className="text-xs text-gray-400">Nothing is kept until Save to Library.</p>
            {typed && (
                <section data-testid="find-group-songbird" className="flex flex-col">
                    <h3 className="text-xs font-medium text-gray-400 py-1">On Songbird</h3>
                    {!songbirdHits && !songbird.isError && <p className="text-xs text-gray-400 py-1">Searching…</p>}
                    {songbirdHits?.length === 0 && !songbird.isError && <p className="text-xs text-gray-400 py-1">no songs on songbird yet</p>}
                    {/* Rows left over from the previous search can be read, not used. */}
                    {rows(songbirdHits, songbird.isPlaceholderData)}
                    {songbird.isError && <p role="alert" className="text-xs text-red-400 py-1">Songbird search failed</p>}
                    <ResultActions>
                        {songbird.hasNextPage && <ShowMore loading={songbird.isFetching} onClick={() => { songbird.fetchNextPage() }} />}
                        {askItunes}
                    </ResultActions>
                </section>
            )}
            {!typed && <ResultActions>{askItunes}</ResultActions>}
            {itunesQuery && (
                <section data-testid="find-group-itunes" className="flex flex-col">
                    <h3 className="text-xs font-medium text-gray-400 py-1 truncate">{`On iTunes for "${itunesQuery}"`}</h3>
                    {!itunesHits && !itunes.isError && <p className="text-xs text-gray-400 py-1">Searching…</p>}
                    {itunesHits?.length === 0 && !itunes.isError && <p className="text-xs text-gray-400 py-1">No results</p>}
                    {rows(itunesHits, itunes.isPlaceholderData)}
                    {itunes.isError && <p role="alert" className="text-xs text-red-400 py-1">iTunes search failed</p>}
                    {(itunes.data?.length ?? 0) > itunesShown && (
                        <ResultActions><ShowMore loading={itunes.isFetching} onClick={() => setItunesShown(n => n + ITUNES_PAGE)} /></ResultActions>
                    )}
                </section>
            )}
        </div>
    )
}

function Row({ hit, onUse, disabled, self }: { hit: FindHit; onUse: Props['onUse']; disabled?: boolean; self?: boolean }) {
    const p = hit.properties
    const url = isSavableArtUrl(p.artworkUrl100 ?? '') ? p.artworkUrl100 : undefined
    // songbird's own art needs the viewer's cookies. Any other address goes through
    // the image optimizer, which fetches iTunes art only.
    const own = hit.source === 'songbird' && hit.artworkCached
    const art = own ? songArtworkUrl(hit.songId, true, url, 100, hit.artworkVersion)
        : url && ITUNES_ART.test(url) ? artworkUrl(url, 100) : null
    const none = <div className="w-11 h-11 shrink-0 rounded bg-gray-100 dark:bg-gray-900 flex items-center justify-center text-gray-400"><FaMusic size={14} /></div>
    const button = 'rounded-lg border border-gray-200 dark:border-gray-700 hover:border-sky-500 hover:text-sky-500 px-2.5 py-1.5 text-xs text-gray-400 whitespace-nowrap transition-colors disabled:opacity-40'
    return (
        <div data-testid="find-row" className="flex flex-wrap items-center gap-2 py-2 border-t border-gray-100 dark:border-gray-800">
            {art ? <ArtImage src={art} alt="" width={44} height={44} className="w-11 h-11 shrink-0 rounded object-cover" unoptimized={own} fallback={none} /> : none}
            <div className="flex-1 min-w-[140px]">
                <div className="text-sm truncate">{p.trackName}</div>
                <div className="text-xs text-gray-400 truncate">
                    {[p.artistName, p.collectionName, p.releaseDate?.slice(0, 4)].filter(Boolean).join(' · ')}
                </div>
                {hit.source === 'songbird' && <span className={`inline-block rounded-full border px-1.5 text-[10px] ${self ? 'border-gray-300 dark:border-gray-700 text-gray-400' : 'border-sky-500/40 text-sky-500'}`}>{self ? 'this song' : 'songbird'}</span>}
            </div>
            <div className="flex gap-1.5 ml-auto">
                <button type="button" onClick={() => onUse(hit, 'artwork')} disabled={disabled || self || !hitArtwork(hit)} className={button}>Use artwork</button>
                <button type="button" onClick={() => onUse(hit, 'all')} disabled={disabled || self} className={button}>Use all</button>
            </div>
        </div>
    )
}
