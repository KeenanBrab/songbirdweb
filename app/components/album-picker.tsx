'use client'
import React, { useEffect, useId, useRef, useState } from 'react'
import { FaLock } from 'react-icons/fa'
import { searchAlbums, type AlbumChoice, type AlbumResult, type AlbumSummary } from '../lib/data'

const SEARCH_DEBOUNCE_MS = 250
const RESULT_LIMIT = 8

interface Props {
    /** The album the song is on now (or the last pick), as shown. */
    name: string
    /** A pick: the choice to send with the save, and the name/artist to show. */
    onPick: (choice: AlbumChoice, shown: { name: string; artist: string }) => void
    /** The album artist a new album gets: '' lets the server use the track artist. */
    newAlbumArtist: string
    /** The song's track artist, which a new album without an album artist takes. */
    trackArtist?: string
    /** Offer only albums that exist, leaving this one out (the merge target). */
    existingOnly?: { except: string }
}

/**
 * The editor's album field: search the albums you can see, or create one.
 * Typing alone changes nothing; only a pick does, so a song can't land on a
 * near-duplicate album by a typo.
 */
export default function AlbumPicker({ name, onPick, newAlbumArtist, trackArtist = '', existingOnly }: Props) {
    const [query, setQuery] = useState(name)
    const [open, setOpen] = useState(false)
    const [results, setResults] = useState<AlbumResult[]>([])
    // The album a new one with the typed name would turn out to be, and for which name.
    // undefined album: the API doesn't decide (an older one); fall back to the exact name.
    const [match, setMatch] = useState<{ query: string; album: AlbumResult | null | undefined } | null>(null)
    const [loading, setLoading] = useState(false)
    const [active, setActive] = useState(0)
    const listId = useId()
    const editing = useRef(false)

    // Show the current album whenever it changes from outside (a pick, a draft load).
    useEffect(() => { if (!editing.current) setQuery(name) }, [name])

    useEffect(() => {
        if (!open) return
        const q = query.trim()
        const controller = new AbortController()
        setLoading(true)
        const timer = setTimeout(() => {
            searchAlbums(q, RESULT_LIMIT, 0, controller.signal, existingOnly ? undefined : { album: newAlbumArtist, track: trackArtist })
                .then(page => {
                    setResults(page.items)
                    setMatch({ query: q, album: page.key_match })
                    setActive(0)
                })
                .catch(() => { if (!controller.signal.aborted) { setResults([]); setMatch(null) } })
                .finally(() => { if (!controller.signal.aborted) setLoading(false) })
        }, SEARCH_DEBOUNCE_MS)
        return () => { clearTimeout(timer); controller.abort() }
    }, [query, open, newAlbumArtist, trackArtist, existingOnly])

    const typed = query.trim()
    // The server decides what counts as the same album. The search is by
    // substring, so a differently spelled match may be missing from it.
    const same = sameAlbum(match?.query === typed ? match.album : null, results, typed)
    const offered = same && !results.some(r => r.id === same.id) ? [same, ...results] : results
    const options: { key: string; label: string; sub?: string; locked?: boolean; pick: () => void }[] = [
        ...offered.filter(r => r.id !== existingOnly?.except).map(r => ({
            key: r.id,
            label: r.name,
            sub: albumDetail(r),
            locked: r.private,
            pick: () => onPick({ id: r.id }, { name: r.name, artist: r.artist }),
        })),
        ...(typed && !same && !existingOnly ? [{
            key: 'create',
            label: `Create '${typed}'`,
            pick: () => onPick({ name: typed, artist: newAlbumArtist }, { name: typed, artist: newAlbumArtist }),
        }] : []),
    ]

    function choose(i: number) {
        const option = options[i]
        if (!option) return
        option.pick()
        editing.current = false
        setOpen(false)
    }

    function close() {
        editing.current = false
        setOpen(false)
        setQuery(name)
    }

    return (
        <div className="relative" data-testid="album-picker">
            <input
                type="text"
                role="combobox"
                aria-label="Album"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={e => { editing.current = true; setQuery(e.target.value); setOpen(true) }}
                onBlur={close}
                onKeyDown={e => {
                    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, options.length - 1)) }
                    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
                    else if (e.key === 'Enter') { e.preventDefault(); choose(active) }
                    else if (e.key === 'Escape') { e.preventDefault(); close(); (e.target as HTMLInputElement).blur() }
                }}
                className="w-full rounded-lg bg-gray-100 dark:bg-gray-900 border border-transparent focus:border-sky-500 px-3 py-1.5 text-base md:text-sm outline-none transition-colors"
            />
            {open && (
                <ul
                    id={listId}
                    role="listbox"
                    className="absolute z-20 left-0 right-0 mt-1 max-h-64 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-800 bg-[var(--background)] shadow-lg"
                >
                    {options.map((o, i) => (
                        <li
                            key={o.key}
                            role="option"
                            aria-selected={i === active}
                            // mousedown, not click: the input's blur would close the list first.
                            onMouseDown={e => { e.preventDefault(); choose(i) }}
                            onMouseEnter={() => setActive(i)}
                            className={`px-3 py-2 cursor-pointer text-sm ${i === active ? 'bg-sky-500/10 text-sky-500' : ''}`}
                        >
                            <span className="block truncate">
                                {o.locked && <FaLock size={9} role="img" aria-label="private" className="inline mr-1.5 -mt-0.5 text-gray-400" />}
                                {o.label}
                            </span>
                            {o.sub && <span className="block truncate text-xs text-gray-400">{o.sub}</span>}
                        </li>
                    ))}
                    {options.length === 0 && (
                        <li className="px-3 py-2 text-sm text-gray-400">{loading ? 'searching…' : 'type an album name'}</li>
                    )}
                </ul>
            )}
        </div>
    )
}

/**
 * The album a song tagged `typed` would land on. The server decides (its
 * `key_match`); an older API sends no such field (undefined), and then only
 * an exact name, case aside, counts.
 */
export function sameAlbum<T extends { name: string }>(answer: T | null | undefined, results: T[], typed: string): T | null {
    if (answer !== undefined) return answer
    return results.find(r => r.name.toLowerCase() === typed.toLowerCase()) ?? null
}

/** Tells same-named albums apart: "Pink Floyd · 8 songs · iTunes". */
export function albumDetail(r: AlbumResult): string {
    const count = `${r.song_count} ${r.song_count === 1 ? 'song' : 'songs'}`
    return [r.artist, count, r.provider === 'itunes' ? 'iTunes' : null].filter(Boolean).join(' · ')
}
