'use client'
import React, { useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { FaMusic, FaTimes } from 'react-icons/fa'
import { ArtImage } from './art-image'
import { artworkUrl, fetchPropertiesFromItunes, searchSongbird, songArtworkUrl } from '../lib/data'
import { useDebouncedValue } from '../lib/use-debounce'
import { hitArtwork, isSavableArtUrl, type FindHit } from '../lib/editor-form'

const SONGBIRD_PAGE = 5
const ITUNES_PAGE = 10
const SOURCES = [['all', 'All'], ['songbird', 'Songbird'], ['itunes', 'iTunes']] as const
type Source = typeof SOURCES[number][0]
const ITUNES_ART = /^https:\/\/([a-z0-9-]+\.)*mzstatic\.com\//i

interface GroupResult {
    hits: FindHit[] | undefined
    failed: boolean
    /** The rows shown answer an earlier search. */
    stale: boolean
    fetching: boolean
    more?: () => void
}

interface Props {
    /** The song being edited, left out of the songbird results. */
    songId: string
    initialQuery: string
    onUse: (hit: FindHit, what: 'artwork' | 'all') => void
    onClose: () => void
    disabled?: boolean
}

/** The editor's search for artwork and details: songs on songbird, then iTunes. */
export default function FindPanel({ songId, initialQuery, onUse, onClose, disabled }: Props) {
    const [text, setText] = useState(initialQuery)
    // iTunes is searched on Enter: it is Apple's, and rate limited. Songbird
    // follows the box as you type.
    const [query, setQuery] = useState(initialQuery.trim())
    const typed = useDebouncedValue(text.trim())
    const [source, setSource] = useState<Source>('all')
    const [itunesShown, setItunesShown] = useState(ITUNES_PAGE)

    // Each page asks for one more than it shows, which says whether there is another.
    const songbird = useInfiniteQuery({
        queryKey: ['find', 'songbird', typed, songId],
        queryFn: async ({ pageParam }) => {
            const found = await searchSongbird(typed, SONGBIRD_PAGE + 1, pageParam)
            const hits = found.slice(0, SONGBIRD_PAGE)
                .filter(s => s.uuid !== songId)
                .map((s): FindHit => ({ source: 'songbird', songId: s.uuid, albumId: s.album_id ?? null, artworkCached: s.artwork_cached, artworkVersion: s.artwork_updated_at, properties: s.properties }))
            return { hits, next: found.length > SONGBIRD_PAGE ? pageParam + SONGBIRD_PAGE : undefined }
        },
        initialPageParam: 0,
        getNextPageParam: page => page.next,
        enabled: !!typed && source !== 'itunes',
        placeholderData: keepPreviousData,
        retry: false,
    })
    // One more than is shown, as above; iTunes has no offset, so the limit grows.
    const itunes = useQuery({
        queryKey: ['find', 'itunes', query, itunesShown],
        queryFn: async (): Promise<FindHit[]> => {
            const found = await fetchPropertiesFromItunes(query, false, itunesShown + 1)
            if (!found) throw new Error('not signed in')
            return found.map(s => ({ source: 'itunes', properties: s.properties! }))
        },
        enabled: !!query && source !== 'songbird',
        placeholderData: keepPreviousData,
        retry: false,
    })

    function search(e: React.FormEvent) {
        e.preventDefault()
        setQuery(text.trim())
        setItunesShown(ITUNES_PAGE)
    }

    const group = (name: string, result: GroupResult, hint?: string) => (
        <section data-testid={`find-group-${name.toLowerCase()}`} className="flex flex-col">
            <h3 className="text-xs font-medium text-gray-400 py-1">{name}{hint && <span className="font-normal"> · {hint}</span>}</h3>
            {result.hits?.length === 0 && !result.failed && <p className="text-xs text-gray-400 py-1">No results</p>}
            {!result.hits && !result.failed && <p className="text-xs text-gray-400 py-1">Searching…</p>}
            {/* Rows left over from the previous search can be read, not used. */}
            {result.hits?.map((hit, i) => <Row key={hit.source === 'songbird' ? hit.songId : i} hit={hit} onUse={onUse} disabled={disabled || result.stale} />)}
            {result.failed && <p role="alert" className="text-xs text-red-400 py-1">{name} search failed</p>}
            {result.more && (
                <button type="button" onClick={result.more} disabled={result.fetching} className="self-start text-xs text-sky-500 hover:text-sky-400 py-2 disabled:opacity-40">
                    Show more from {name}
                </button>
            )}
        </section>
    )

    return (
        <div data-testid="find-panel" className="mt-5 rounded-xl border border-gray-200 dark:border-gray-800 p-3 flex flex-col gap-2">
            <form onSubmit={search} className="flex gap-2 items-center">
                <input autoFocus aria-label="Search artwork and details" value={text} onChange={e => setText(e.target.value)}
                    className="flex-1 min-w-0 rounded-lg bg-gray-100 dark:bg-gray-900 border border-transparent focus:border-sky-500 px-3 py-1.5 text-base md:text-sm outline-none" />
                <button type="submit" className="px-3 py-1.5 rounded-lg text-sm bg-sky-500 hover:bg-sky-400 text-white">Search</button>
                <button type="button" onClick={onClose} aria-label="Close search" className="p-2 text-gray-400 hover:text-gray-200 touch-manipulation"><FaTimes size={12} /></button>
            </form>
            <div className="flex gap-1.5">
                {SOURCES.map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={source === key} onClick={() => setSource(key)}
                        className={`rounded-full border px-3 py-1 text-xs ${source === key ? 'border-sky-500 text-sky-500' : 'border-gray-200 dark:border-gray-700 text-gray-400'}`}>
                        {label}
                    </button>
                ))}
            </div>
            <p className="text-xs text-gray-400">Nothing is kept until Save to Library.</p>
            {typed && source !== 'itunes' && group('Songbird', {
                hits: songbird.data?.pages.flatMap(p => p.hits),
                failed: songbird.isError,
                stale: songbird.isPlaceholderData,
                fetching: songbird.isFetching,
                more: songbird.hasNextPage ? () => { songbird.fetchNextPage() } : undefined,
            })}
            {query && source !== 'songbird' && group('iTunes', {
                hits: itunes.data?.slice(0, itunesShown),
                failed: itunes.isError,
                stale: itunes.isPlaceholderData,
                fetching: itunes.isFetching,
                more: (itunes.data?.length ?? 0) > itunesShown ? () => setItunesShown(n => n + ITUNES_PAGE) : undefined,
            }, text.trim() && text.trim() !== query ? 'press Enter to search' : undefined)}
        </div>
    )
}

function Row({ hit, onUse, disabled }: { hit: FindHit; onUse: Props['onUse']; disabled?: boolean }) {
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
                {hit.source === 'songbird' && <span className="inline-block rounded-full border border-sky-500/40 text-sky-500 px-1.5 text-[10px]">songbird</span>}
            </div>
            <div className="flex gap-1.5 ml-auto">
                <button type="button" onClick={() => onUse(hit, 'artwork')} disabled={disabled || !hitArtwork(hit)} className={button}>Use artwork</button>
                <button type="button" onClick={() => onUse(hit, 'all')} disabled={disabled} className={button}>Use all</button>
            </div>
        </div>
    )
}
