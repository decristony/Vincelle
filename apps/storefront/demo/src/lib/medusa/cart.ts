"use client"
import { change, find, readBag, writeBag } from "../demo/bag"

/** Demonstração: a sacola fica neste navegador. Mesmas funções que a loja completa chama no servidor. */
export type ActionResult = { ok: true } | { ok: false; error: string }
const FULL: ActionResult = { ok: false, error: "Quantidade indisponível em estoque." }

export async function addToCart(variantId: string, quantity = 1): Promise<ActionResult> {
  const v = find(variantId)
  if (!v) return { ok: false, error: "Escolha uma opção." }
  const bag = readBag()
  const total = (bag.find((i) => i.id === variantId)?.q ?? 0) + Math.max(1, Math.floor(quantity))
  if (total > v.stock) return FULL
  writeBag(change(bag, variantId, total))
  return { ok: true }
}

export async function updateLineItem(lineId: string, quantity: number): Promise<ActionResult> {
  if (quantity > (find(lineId)?.stock ?? 0)) return FULL
  writeBag(change(readBag(), lineId, quantity))
  return { ok: true }
}

/** Só para os cabeçalhos de outros temas, que a demonstração não usa. */
export const cartCount = async () => 0
