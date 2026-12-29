"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"

type Props<T extends string> = { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }

/** Menu de escolha com a cara da loja: a lista aberta também é nossa, não a do navegador. */
export function Pick<T extends string>({ label, value, options, onChange }: Props<T>) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const chosen = Math.max(0, options.findIndex(([k]) => k === value))

  const show = () => { setAt(chosen); setOpen(true) }
  const close = () => { setOpen(false); button.current?.focus({ preventScroll: true }) }
  const choose = (i: number) => { close(); if (options[i][0] !== value) onChange(options[i][0]) }

  useEffect(() => {
    if (!open) return
    list.current?.focus({ preventScroll: true })
    list.current?.scrollIntoView({ block: "nearest" })
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  const keys = (e: KeyboardEvent) => {
    const last = options.length - 1
    const to = { ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last }[e.key]
    if (to !== undefined) { e.preventDefault(); setAt(to) }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(at) }
    else if (e.key === "Escape") { e.preventDefault(); close() }
    else if (e.key === "Tab") setOpen(false)
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Letra inicial: procura a partir da próxima opção e dá a volta
      const next = options.map((_, i) => (at + 1 + i) % options.length).find((i) => options[i][1].toLowerCase().startsWith(e.key.toLowerCase()))
      if (next !== undefined) setAt(next)
    }
  }

  return (
    <div ref={box} className="ed-pick">
      <button ref={button} type="button" className="ed-control" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={`${label}: ${options[chosen][1]}`}
        onClick={() => (open ? close() : show())} onKeyDown={(e) => { if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); show() } }}>
        {options[chosen][1]}
        <svg width="11" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m1 1.500 5 5 5-5" /></svg>
      </button>
      {open && (
        <ul ref={list} id={id} role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={`${id}-${at}`} onKeyDown={keys}>
          {options.map(([k, l], i) => (
            <li key={k} id={`${id}-${i}`} role="option" aria-selected={i === chosen} data-at={i === at || undefined} onPointerMove={() => setAt(i)} onClick={() => choose(i)}>{l}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
