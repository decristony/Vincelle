"use client"
import { useSyncExternalStore } from "react"
import type { Line } from "@/components/cart/line-item"
import variants from "../../../dados/variacoes.json"

type Item = { id: string; q: number }
type Variant = { id: string; title: string; variant: string; handle: string; thumbnail: string; unit: number; stock: number }
const KEY = "vincelle-demo-sacola"
const CHANGED = "vincelle:sacola"
const NONE: Line[] = []
const byId = new Map((variants as Variant[]).map((v) => [v.id, v]))
export const find = (id: string) => byId.get(id)

/** Sem acesso ao armazenamento (navegação privada restrita), a sacola vale só até fechar a página. */
let memory = "[]"
function raw() {
  try { return localStorage.getItem(KEY) ?? memory } catch { return memory }
}
function parse(text: string): Item[] {
  try {
    const list: unknown = JSON.parse(text)
    return Array.isArray(list) ? list.filter((i): i is Item => byId.has(i?.id) && Number.isInteger(i?.q) && i.q > 0) : []
  } catch { return [] }
}
export const readBag = () => parse(raw())
export function writeBag(list: Item[]) {
  memory = JSON.stringify(list)
  try { localStorage.setItem(KEY, memory) } catch { /* fica na memória */ }
  window.dispatchEvent(new Event(CHANGED))
}
export function change(list: Item[], id: string, q: number): Item[] {
  if (q <= 0) return list.filter((i) => i.id !== id)
  return list.some((i) => i.id === id) ? list.map((i) => (i.id === id ? { id, q } : i)) : [...list, { id, q }]
}

let last = { text: "", lines: NONE }
function lines(): Line[] {
  const text = raw()
  if (text !== last.text) {
    last = { text, lines: parse(text).map(({ id, q }) => {
      const v = byId.get(id)!
      return { id, variantId: id, title: v.title, variant: v.variant, handle: v.handle, thumbnail: v.thumbnail, quantity: q, unit: v.unit, total: v.unit * q, currency: "brl" }
    }) }
  }
  return last.lines
}
function subscribe(cb: () => void) {
  window.addEventListener(CHANGED, cb)
  window.addEventListener("storage", cb)
  return () => { window.removeEventListener(CHANGED, cb); window.removeEventListener("storage", cb) }
}
/** Itens da sacola; no HTML gerado ela sai vazia e se completa ao abrir. */
export function useBag() {
  const list = useSyncExternalStore(subscribe, lines, () => NONE)
  return { lines: list, pieces: list.reduce((s, l) => s + l.quantity, 0), total: list.reduce((s, l) => s + l.total, 0) }
}
