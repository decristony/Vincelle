"use server"

import type { HttpTypes } from "@medusajs/types"
import { revalidatePath } from "next/cache"
import { storeFetch } from "./client"
import { clearCartId, getAuthHeaders, getCartId, setCartId } from "./cookies"
import { getRegion } from "./region"

export type Cart = HttpTypes.StoreCart

const CART_FIELDS =
  "id,email,currency_code,region_id,customer_id,subtotal,total,item_total,shipping_total,discount_total,tax_total,*items,*items.variant,*items.variant.options,*items.product,*promotions,*shipping_address,*billing_address,*shipping_methods,*payment_collection,*payment_collection.payment_sessions"

export type ActionResult = { ok: true } | { ok: false; error: string }

function message(e: unknown) {
  const m = (e as { message?: string })?.message ?? ""
  if (/inventory|stock|estoque/i.test(m)) return "Quantidade indisponível em estoque."
  return m || "Não foi possível concluir. Tente de novo."
}

/** Carrinho atual (sem cache). */
export async function retrieveCart(): Promise<Cart | null> {
  const id = await getCartId()
  if (!id) return null
  try {
    const { cart } = await storeFetch<{ cart: Cart }>(`/store/carts/${id}`, {
      query: { fields: CART_FIELDS },
      headers: await getAuthHeaders(),
      revalidate: false,
    })
    return cart
  } catch {
    return null
  }
}

async function getOrCreateCart(): Promise<Cart> {
  const existing = await retrieveCart()
  if (existing && !(existing as { completed_at?: string }).completed_at) return existing
  const region = await getRegion()
  const { cart } = await storeFetch<{ cart: Cart }>("/store/carts", {
    method: "POST",
    body: { region_id: region?.id },
    headers: await getAuthHeaders(),
  })
  await setCartId(cart.id)
  return cart
}

export async function addToCart(variantId: string, quantity = 1): Promise<ActionResult> {
  try {
    if (!variantId) return { ok: false, error: "Escolha uma opção." }
    const cart = await getOrCreateCart()
    await storeFetch(`/store/carts/${cart.id}/line-items`, {
      method: "POST",
      body: { variant_id: variantId, quantity: Math.max(1, Math.min(99, Math.floor(quantity))) },
      headers: await getAuthHeaders(),
    })
    revalidatePath("/", "layout")
    return { ok: true }
  } catch (e) {
    return { ok: false, error: message(e) }
  }
}

export async function updateLineItem(lineId: string, quantity: number): Promise<ActionResult> {
  try {
    const id = await getCartId()
    if (!id) return { ok: false, error: "Carrinho não encontrado." }
    if (quantity <= 0) {
      await storeFetch(`/store/carts/${id}/line-items/${lineId}`, { method: "DELETE", headers: await getAuthHeaders() })
    } else {
      await storeFetch(`/store/carts/${id}/line-items/${lineId}`, {
        method: "POST",
        body: { quantity: Math.min(99, Math.floor(quantity)) },
        headers: await getAuthHeaders(),
      })
    }
    revalidatePath("/", "layout")
    return { ok: true }
  } catch (e) {
    return { ok: false, error: message(e) }
  }
}

export async function forgetCart() {
  await clearCartId()
}

export async function cartCount(): Promise<number> {
  const cart = await retrieveCart()
  return (cart?.items ?? []).reduce((s, i) => s + (i.quantity ?? 0), 0)
}
