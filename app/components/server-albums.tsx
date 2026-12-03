'use client'
import { useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { FaLock } from 'react-icons/fa'
import { searchAlbums, type AlbumResult } from '../lib/data'
import AlbumRow from './album-row'
import { buttonClass } from './button'
import { nextLimit, SERVER_MAX, SHOW_MORE_STEP } from '../lib/show-more'

/** The buttons under a list of results, on one line; a long one cuts off. */
export function ResultActions({ children }: { children: React.ReactNode }) {
    return <div className="flex items-start gap-x-2">{children}</div>
}

/**
 * Album search's first section: albums already on the server that you can see,
 * each with its album row. "Show more" asks for 10 more; `action` sits beside it.
 */
export default function ServerAlbums({ query, onOpen, action }: { query: string; onOpen: (album: AlbumResult) => void; action?: React.ReactNode }) {
    const q = query.trim()
    const [more, setMore] = useState({ query: q, limit: SHOW_MORE_STEP })
    const limit = more.query === q ? more.limit : SHOW_MORE_STEP

    const { data, isFetching, isPending } = useQuery({
        queryKey: ['album-server-search', q, limit],
        queryFn: ({ signal }) => searchAlbums(q, limit, 0, signal),
        enabled: q.length >= 1,
        placeholderData: keepPreviousData,
        retry: false,
    })
    const items = data?.items ?? []

    if (!q || items.length === 0) {
        return (
            <>
                {q && !isPending && !isFetching && <p className="text-gray-400 text-sm pb-2">no albums on songbird yet</p>}
                <ResultActions>{action}</ResultActions>
            </>
        )
    }

    return (
        <div data-testid="server-albums">
            <div className="grid grid-cols-1 2xl:grid-cols-4 xl:grid-cols-3 lg:grid-cols-2 gap-2 md:gap-4">
                {items.map(a => (
                    <button
                        key={a.id}
                        type="button"
                        data-server-album={a.id}
                        onClick={() => onOpen(a)}
                        className="min-w-0 text-left rounded-md p-2 px-3 hover:bg-gray-200 dark:hover:bg-gray-900"
                    >
                        <span className="block font-medium truncate">
                            {a.private && <FaLock className="inline mr-1.5 mb-0.5 text-xs text-gray-400" aria-label="private" data-testid="album-lock" />}
                            {a.name}
                        </span>
                        <span className="block font-medium text-sky-500 truncate">{a.artist}</span>
                        <AlbumRow inLibrary={a.in_library_count} onSongbird={a.song_count} trackCount={a.track_count} />
                    </button>
                ))}
            </div>
            <ResultActions>
                {data?.has_more && limit < SERVER_MAX && (
                    <ShowMore loading={isFetching} onClick={() => setMore({ query: q, limit: nextLimit(limit, SERVER_MAX) })} />
                )}
                {action}
            </ResultActions>
        </div>
    )
}

export function ShowMore({ onClick, loading }: { onClick: () => void; loading?: boolean }) {
    return (
        <button
            type="button"
            data-testid="show-more"
            onClick={onClick}
            disabled={loading}
            className={`${buttonClass()} mt-2 shrink-0`}
        >
            {loading ? 'loading…' : 'show more'}
        </button>
    )
}
