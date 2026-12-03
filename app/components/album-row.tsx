import { albumRow, type AlbumCounts } from '../lib/show-more'

const percent = (share: number) => `${share * 100}%`

/** An album's counts, and the same at a glance in a thin bar in the player's progress colours. */
export default function AlbumRow(counts: AlbumCounts) {
    const { text, bar } = albumRow(counts)
    return (
        <span className="block">
            <span className="block text-sm text-gray-500" data-testid="album-count">{text}</span>
            {/* The text above says it all. */}
            <span aria-hidden="true" data-testid="album-bar" className="flex h-0.5 w-full max-w-xs mt-1 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700">
                <span className="h-full bg-sky-500" style={{ width: percent(bar.library) }} />
                <span className="h-full bg-gray-400/40 dark:bg-gray-500/40" style={{ width: percent(bar.songbird) }} />
            </span>
        </span>
    )
}
