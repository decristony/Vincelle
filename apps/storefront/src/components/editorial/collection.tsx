"use client"

import { addTransitionType, startTransition, useDeferredValue, useMemo, useState } from "react"
import type { Piece } from "@/lib/editorial"
import { SearchIcon } from "../app/icons"
import { PieceGrid } from "./card"
import { Words } from "./words"

const ORDERS = [["destaque", "Destaques"], ["novas", "Novidades"], ["menor", "Menor preço"], ["maior", "Maior preço"]] as const
type Order = (typeof ORDERS)[number][0]
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

/** Segunda dobra: a coleção inteira, com categorias, busca, tamanho e ordem na própria página. */
export function Collection({ pieces, categories, season, title, text }: { pieces: Piece[]; categories: string[]; season: string; title: string; text: string }) {
  const [category, setCategory] = useState("")
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [size, setSize] = useState("")
  const [stock, setStock] = useState(false)
  // Depois do primeiro filtro a entrada da rolagem sai de cena e as peças trocam de lugar deslizando
  const [touched, setTouched] = useState(false)
  const change = (fn: () => void) => { setTouched(true); startTransition(() => { addTransitionType("filtro"); fn() }) }
  const [order, setOrder] = useState<Order>("destaque")
  const q = useDeferredValue(plain(query.trim()))
  const sizes = useMemo(() => [...new Set(["PP", "P", "M", "G", "GG"].filter((s) => pieces.some((p) => p.sizes.some((x) => x.label === s))))], [pieces])

  const shown = useMemo(() => {
    const list = pieces.filter((p) =>
      (!category || p.category === category) &&
      (!stock || p.available) &&
      (!size || p.sizes.some((s) => s.label === size && s.ok)) &&
      (!q || plain(`${p.title} ${p.category} ${p.color} ${p.ref}`).includes(q)))
    if (order === "menor") list.sort((a, b) => a.amount - b.amount)
    if (order === "maior") list.sort((a, b) => b.amount - a.amount)
    if (order === "novas") list.sort((a, b) => Number(b.isNew) - Number(a.isNew))
    return list
  }, [pieces, category, stock, size, q, order])
  const extra = Number(!!size) + Number(stock)
  const clear = () => { setQuery(""); change(() => { setCategory(""); setSize(""); setStock(false) }) }

  return (
    <section id="colecao" className="ed-collection" aria-labelledby="colecao-titulo">
      <div className="ed-wrap">
        <div className="ed-head" suppressHydrationWarning data-in="text">
          <div>
            <p>{season}</p>
            <h2 id="colecao-titulo" className="sf-display"><Words text={title} /></h2>
          </div>
          <div>
            <p>{text}</p>
            <p className="ed-count" aria-live="polite">{shown.length === pieces.length ? `${pieces.length} peças` : `${shown.length} de ${pieces.length} peças`}</p>
          </div>
        </div>
        <div className="ed-tools">
          <div className="ed-tabs" role="group" aria-label="Categorias">
            {["", ...categories].map((c) => <button key={c} type="button" aria-pressed={category === c} onClick={() => change(() => setCategory(c))}>{c || "Tudo"}</button>)}
          </div>
          <div className="ed-controls">
            <label className="ed-search"><SearchIcon size={16} /><span className="sr-only">Buscar na coleção</span><input type="search" value={query} onChange={(e) => { setTouched(true); setQuery(e.target.value) }} placeholder="Buscar na coleção" /></label>
            <button type="button" className="ed-control" aria-expanded={open} aria-controls="ed-filtros" data-on={open || extra > 0} onClick={() => setOpen((o) => !o)}>
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M1 4.500h7M12 4.500h3M1 11.500h3M8 11.500h7" /><circle cx="10" cy="4.500" r="1.800" /><circle cx="6" cy="11.500" r="1.800" /></svg>
              Filtros{extra > 0 && ` (${extra})`}
            </button>
            <label className="ed-control ed-order"><span className="sr-only">Ordenar por</span>
              <select value={order} onChange={(e) => { const to = e.target.value as Order; change(() => setOrder(to)) }}>{ORDERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            </label>
          </div>
          {open && (
            <div id="ed-filtros" className="ed-filters">
              <div role="group" aria-label="Tamanho"><span>Tamanho</span>{sizes.map((s) => <button key={s} type="button" aria-pressed={size === s} onClick={() => change(() => setSize(size === s ? "" : s))}>{s}</button>)}</div>
              <label><input type="checkbox" role="switch" checked={stock} onChange={(e) => { const on = e.target.checked; change(() => setStock(on)) }} />Só peças em estoque</label>
              {extra > 0 && <button type="button" className="sf-link" onClick={clear}>Limpar filtros</button>}
            </div>
          )}
        </div>
        {shown.length ? <PieceGrid pieces={shown} enter={!touched} /> : (
          <div className="ed-none">
            <p className="sf-display">Nenhuma peça com esses filtros</p>
            <p>Tente outro tamanho ou limpe a busca.</p>
            <button type="button" className="sf-btn" onClick={clear}>Ver a coleção inteira</button>
          </div>
        )}
      </div>
    </section>
  )
}
