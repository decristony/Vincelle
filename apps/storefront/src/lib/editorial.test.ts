import assert from "node:assert/strict"
import { test } from "node:test"
import { toPiece } from "./editorial.ts"

type Product = Parameters<typeof toPiece>[0]

const variant = (label: string, stock: number) => ({ id: `v-${label}`, title: label, manage_inventory: true, inventory_quantity: stock, options: [{ value: label }], calculated_price: { calculated_amount: 900, original_amount: 1200, currency_code: "brl" } })
const product = (extra: object = {}) => ({ id: "p", handle: "blazer", title: "Blazer", thumbnail: "a.jpg", images: [{ url: "b.jpg", rank: 1 }, { url: "a.jpg", rank: 0 }], variants: [variant("G", 2), variant("PP", 0), variant("M", 1)], categories: [{ name: "Blazers" }], ...extra }) as unknown as Product

test("tamanhos na ordem de vestir, com o esgotado marcado", () => {
  assert.deepEqual(toPiece(product()).sizes, [{ label: "PP", variant: "v-PP", ok: false }, { label: "M", variant: "v-M", ok: true }, { label: "G", variant: "v-G", ok: true }])
})
test("preço de promoção e segunda foto", () => {
  const p = toPiece(product())
  assert.deepEqual([p.amount, p.original, p.photo, p.second], [900, 1200, "a.jpg", "b.jpg"])
})
test("dados do painel fora do formato são ignorados", () => {
  const p = toPiece(product({ metadata: { cor_hex: "red;background:url(x)", marcador: "aqui", novo: true } }))
  assert.deepEqual([p.hex, p.mark, p.isNew], ["", null, false])
  assert.deepEqual(toPiece(product({ metadata: { cor_hex: "#8E442D", marcador: "48, 31.5" } })).mark, { x: 48, y: 31.5 })
})
