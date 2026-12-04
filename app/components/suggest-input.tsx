'use client'
import React, { useEffect, useId, useState } from 'react'
import { fetchSuggestions, type Suggestion, type SuggestField } from '../lib/data'

const SEARCH_DEBOUNCE_MS = 200

interface Props {
    id: string
    field: SuggestField
    value: string
    onChange: (value: string) => void
    className: string
}

/** A free text field that offers the values songs on songbird already use. */
export default function SuggestInput({ id, field, value, onChange, className }: Props) {
    const [open, setOpen] = useState(false)
    const [results, setResults] = useState<Suggestion[]>([])
    const [active, setActive] = useState(-1)
    const listId = useId()

    useEffect(() => {
        if (!open) return
        const controller = new AbortController()
        const timer = setTimeout(() => {
            fetchSuggestions(field, value.trim(), controller.signal)
                .then(found => { setResults(found); setActive(-1) })
                .catch(() => { if (!controller.signal.aborted) setResults([]) })
        }, SEARCH_DEBOUNCE_MS)
        return () => { clearTimeout(timer); controller.abort() }
    }, [field, value, open])

    const shown = open && results.length > 0

    function pick(s: Suggestion) {
        onChange(s.value)
        setOpen(false)
    }

    function onKeyDown(e: React.KeyboardEvent) {
        if (!shown) return
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const step = e.key === 'ArrowDown' ? 1 : -1
            setActive(i => i < 0 ? (step > 0 ? 0 : results.length - 1) : (i + step + results.length) % results.length)
        } else if (e.key === 'Enter' && results[active]) {
            e.preventDefault()
            pick(results[active])
        } else if (e.key === 'Escape') {
            e.stopPropagation()
            setOpen(false)
        }
    }

    return (
        <div className="relative">
            <input
                id={id}
                type="text"
                role="combobox"
                aria-expanded={shown}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
                autoComplete="off"
                value={value}
                onChange={e => { onChange(e.target.value); setOpen(true) }}
                onFocus={() => setOpen(true)}
                onClick={() => setOpen(true)}
                onBlur={() => setOpen(false)}
                onKeyDown={onKeyDown}
                className={className}
            />
            {shown && (
                <ul id={listId} role="listbox" className="absolute z-20 left-0 right-0 top-full mt-1 max-h-60 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg">
                    {results.map((s, i) => (
                        <li
                            key={s.value}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === active}
                            // Before the blur that would close the list.
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => pick(s)}
                            className={`flex justify-between gap-3 px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 ${i === active ? 'bg-gray-100 dark:bg-gray-800' : ''}`}
                        >
                            <span className="truncate">{s.value}</span>
                            <span className="text-xs text-gray-400 shrink-0">{s.count} {s.count === 1 ? 'song' : 'songs'}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
