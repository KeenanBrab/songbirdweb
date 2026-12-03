'use client'
import { useEffect, useRef } from 'react'

/** The app's one "are you sure?", in place of the browser's own prompt. */
export default function ConfirmDialog({ title, message, confirmLabel, busy, busyLabel, onConfirm, onCancel }: {
    title: string
    message: string
    confirmLabel: string
    busy?: boolean
    busyLabel?: string
    onConfirm: () => void
    onCancel: () => void
}) {
    const cancel = useRef(onCancel)
    useEffect(() => { cancel.current = onCancel })
    useEffect(() => {
        // Captured, so Escape closes this and not what lies under it.
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return
            e.stopPropagation()
            cancel.current()
        }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
    }, [])

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4" onClick={e => { e.stopPropagation(); onCancel() }}>
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                data-testid="confirm-dialog"
                className="bg-surface border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl max-w-sm w-full p-6 flex flex-col gap-4"
                onClick={e => e.stopPropagation()}
            >
                <div>
                    <p className="font-semibold text-base break-words">{title}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 break-words">{message}</p>
                </div>
                <div className="flex items-center gap-3 justify-end">
                    <button type="button" autoFocus onClick={onCancel} className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-400 transition-colors">
                        Cancel
                    </button>
                    <button type="button" onClick={onConfirm} disabled={busy} className="px-4 py-1.5 bg-red-500 hover:bg-red-400 text-white rounded-full text-sm font-medium transition-colors disabled:opacity-40">
                        {busy && busyLabel ? busyLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}
