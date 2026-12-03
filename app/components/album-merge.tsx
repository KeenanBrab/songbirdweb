'use client'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mergeAlbum, type AlbumResult } from '../lib/data'
import { queryKeys } from '../lib/query-keys'
import { routes } from '../lib/routes'
import AlbumPicker from './album-picker'
import ConfirmDialog from './confirm-dialog'
import { useToast } from './toast'

/** The admin's "merge into…": pick the album that survives, confirm, and go there. */
export default function AlbumMerge({ album }: { album: AlbumResult }) {
    const [picking, setPicking] = useState(false)
    const [into, setInto] = useState<{ id: string, name: string, artist: string } | null>(null)
    const except = useMemo(() => ({ except: album.id }), [album.id])
    const router = useRouter()
    const queryClient = useQueryClient()
    const { showToast } = useToast()

    const merge = useMutation({
        mutationFn: (into: string) => mergeAlbum(album.id, into),
        onSuccess: (_, into) => {
            setPicking(false)
            router.replace(`${routes.downloadAlbum}?album=${encodeURIComponent(into)}`)
            for (const queryKey of [['album-catalog', into], ['album-missing', into], ['album-server-search'], ['album-store-match'], queryKeys.library, queryKeys.librarySongs]) {
                queryClient.invalidateQueries({ queryKey })
            }
            showToast('albums merged')
        },
        onError: () => showToast("couldn't merge the albums"),
    })

    const by = (artist: string) => (artist ? ` by ${artist}` : '')

    if (!picking) {
        return (
            <button type="button" data-testid="album-merge" onClick={() => setPicking(true)} className="text-xs text-gray-400 hover:text-sky-500 pb-1">
                merge into…
            </button>
        )
    }

    return (
        <div data-testid="album-merge-picker" className="max-w-sm pb-2">
            <AlbumPicker
                name=""
                newAlbumArtist=""
                existingOnly={except}
                onPick={(choice, picked) => {
                    if ('id' in choice) setInto({ id: choice.id, name: picked.name, artist: picked.artist })
                }}
            />
            {into && (
                <ConfirmDialog
                    title="Merge albums?"
                    message={`Merge '${album.name}'${by(album.artist)} into '${into.name}'${by(into.artist)}? Songs and share links move to '${into.name}'. This can't be undone.`}
                    confirmLabel="Yes, merge"
                    onConfirm={() => { setInto(null); merge.mutate(into.id) }}
                    onCancel={() => setInto(null)}
                />
            )}
            <button type="button" onClick={() => setPicking(false)} disabled={merge.isPending} className="text-xs text-gray-400 hover:text-sky-500 pt-1">
                {merge.isPending ? 'merging…' : 'cancel'}
            </button>
        </div>
    )
}
