'use client'
import { useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { matchStoreAlbums, type DownloadedSong } from '../lib/data'
import { mergeAlbumTracks } from '../lib/album-tracks'
import { routes } from '../lib/routes'
import AlbumRow from './album-row'
import SongsSelector from './songs'

/**
 * An iTunes album with nothing on songbird, laid out as the album page is: every
 * track missing. Once one is downloaded the album exists, and its page takes over.
 */
export default function StoreAlbum({ collectionId, songs }: { collectionId: string; songs: DownloadedSong[] }) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const queryClient = useQueryClient()
    const tracks = useMemo(() => mergeAlbumTracks([], songs), [songs])
    const { collectionName: name, collectionArtistName, artistName } = tracks[0].properties
    const artist = collectionArtistName || artistName

    async function openAlbumPage() {
        const matches = await matchStoreAlbums([{ collectionId: Number(collectionId), collectionName: name, artistName: artist, trackCount: tracks.length }])
            .catch(() => [])
        queryClient.invalidateQueries({ queryKey: ['album-store-match'] })
        queryClient.invalidateQueries({ queryKey: ['album-server-search'] })
        if (!matches[0]) return
        const params = new URLSearchParams(searchParams)
        for (const key of ['query', 'lookup', 'limit']) params.delete(key)
        params.set('mode', 'album')
        params.set('album', matches[0].album_id)
        params.set('itunes', collectionId)
        router.replace(`${routes.downloadAlbum}?${params.toString()}`)
    }

    return (
        <section data-testid="store-album" className="px-2 py-3">
            <div className="min-w-0 pb-1">
                <h2 className="text-lg font-medium truncate">{name}</h2>
                <p className="text-sky-500 font-medium truncate">{artist}</p>
                <AlbumRow inLibrary={0} onSongbird={0} trackCount={tracks.length} />
            </div>
            <p data-testid="album-match" className="text-xs text-gray-400 py-1">{`${tracks.length} missing · iTunes: “${name}”`}</p>
            <SongsSelector songs={tracks} label="Tracks" trackList onDownloaded={openAlbumPage} />
        </section>
    )
}
