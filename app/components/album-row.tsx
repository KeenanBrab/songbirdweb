import { albumRow, type AlbumCounts } from '../lib/show-more'

export default function AlbumRow(counts: AlbumCounts) {
    const row = albumRow(counts)
    return (
        <span className="block text-sm text-gray-500">
            {row.total && <span className="block" data-testid="album-total">{row.total}</span>}
            <span className="block" data-testid="album-count">{row.counts}</span>
        </span>
    )
}
