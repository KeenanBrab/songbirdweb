import { AlbumProps, StoreMatch } from "../lib/data";
import AlbumRow from "./album-row";

export default function Album({ album, match, matched, selected, onClick }: { album: AlbumProps, match?: StoreMatch, matched: boolean, selected: boolean, onClick: () => void }) {
    return (
        <button onClick={onClick} disabled={selected} className="min-w-0 w-full text-left dark:disabled:bg-gray-800 dark:hover:bg-gray-900 disabled:bg-gray-300 hover:bg-gray-200 rounded-md p-2">
            <div className="flex rounded-lg min-w-0">
                <div className="flex flex-col px-3 min-w-0">
                    <span className="font-medium truncate">{album.collectionName}</span>
                    <span className="font-medium text-sky-500 truncate">{album.artistName}</span>
                    {matched ? (
                        <AlbumRow inLibrary={match?.in_library_count ?? 0} onSongbird={match?.song_count ?? 0} trackCount={album.trackCount} />
                    ) : (
                        // What songbird has isn't known (yet, or the check failed).
                        <span className="block text-sm text-gray-500" data-testid="album-total">{`${album.trackCount} songs`}</span>
                    )}
                </div>
            </div>
        </button>
    );
}
