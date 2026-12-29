"use server"

import type { HttpTypes } from "@medusajs/types"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { storeFetch } from "./client"
import { clearCartId, getAuthHeaders, getCartId } from "./cookies"
import type { ActionResult } from "./cart"

export type FormState = { ok?: boolean; error?: string; fields?: Record<string, string> } | null

function msg(e: unknown, fallback: string) {
  const m = (e as { message?: string })?.message ?? ""
  if (/promotion|promo/i.test(m) && /not found|invalid|não/i.test(m)) return "Cupom inválido ou expirado."
  if (/enough stock|inventory/i.test(m)) return "Um dos itens acabou enquanto você comprava. Volte à sacola e diminua a quantidade ou troque a opção."
  return m && !/^\w+Error/.test(m) ? m : fallback
}

async function cartIdOrFail() {
  const id = await getCartId()
  if (!id) throw new Error("Seu carrinho expirou. Adicione os produtos de novo.")
  return id
}

const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max)

export async function applyCoupon(_: FormState, form: FormData): Promise<FormState> {
  const code = s(form, "code", 60).toUpperCase()
  if (!code) return { error: "Digite o código do cupom." }
  try {
    await storeFetch(`/store/carts/${await cartIdOrFail()}/promotions`, { method: "POST", body: { promo_codes: [code] }, headers: await getAuthHeaders() })
    revalidatePath("/", "layout")
    return { ok: true }
  } catch (e) {
    return { error: msg(e, "Cupom inválido ou expirado.") }
  }
}

export async function removeCoupon(code: string): Promise<ActionResult> {
  try {
    await storeFetch(`/store/carts/${await cartIdOrFail()}/promotions`, { method: "DELETE", body: { promo_codes: [code] }, headers: await getAuthHeaders() })
    revalidatePath("/", "layout")
    return { ok: true }
  } catch (e) {
    return { ok: false, error: msg(e, "Não foi possível remover o cupom.") }
  }
}

/** Etapa 1+2: e-mail e endereço de entrega (o de cobrança é o mesmo). */
export async function saveAddress(_: FormState, form: FormData): Promise<FormState> {
  const fields = Object.fromEntries(
    ["email", "first_name", "last_name", "phone", "postal_code", "address_1", "number", "address_2", "district", "city", "province"].map((k) => [k, s(form, k)])
  )
  const errors: string[] = []
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) errors.push("e-mail")
  if (!fields.first_name) errors.push("nome")
  if (!fields.last_name) errors.push("sobrenome")
  if (fields.postal_code.replace(/\D/g, "").length !== 8) errors.push("CEP")
  if (!fields.address_1) errors.push("rua")
  if (!fields.number) errors.push("número")
  if (!fields.city) errors.push("cidade")
  if (!/^[A-Z]{2}$/.test(fields.province.toUpperCase())) errors.push("estado (UF)")
  if (fields.phone.replace(/\D/g, "").length < 10) errors.push("telefone com DDD")
  if (errors.length) return { error: `Confira: ${errors.join(", ")}.`, fields }
  const address = {
    first_name: fields.first_name,
    last_name: fields.last_name,
    phone: fields.phone.replace(/\D/g, ""),
    postal_code: fields.postal_code.replace(/\D/g, "").replace(/^(\d{5})(\d{3})$/, "$1-$2"),
    address_1: `${fields.address_1}, ${fields.number}`,
    address_2: [fields.address_2, fields.district].filter(Boolean).join(" — "),
    city: fields.city,
    province: fields.province.toUpperCase(),
    country_code: "br",
  }
  try {
    await storeFetch(`/store/carts/${await cartIdOrFail()}`, {
      method: "POST",
      body: { email: fields.email.toLowerCase(), shipping_address: address, billing_address: address },
      headers: await getAuthHeaders(),
    })
  } catch (e) {
    return { error: msg(e, "Não foi possível salvar o endereço."), fields }
  }
  redirect("/checkout?etapa=entrega")
}

export async function listShippingOptions(): Promise<HttpTypes.StoreCartShippingOption[]> {
  const id = await getCartId()
  if (!id) return []
  const { shipping_options } = await storeFetch<{ shipping_options: HttpTypes.StoreCartShippingOption[] }>("/store/shipping-options", {
    query: { cart_id: id },
    headers: await getAuthHeaders(),
    revalidate: false,
  })
  return shipping_options
}

export async function chooseShipping(_: FormState, form: FormData): Promise<FormState> {
  const option = s(form, "option_id")
  if (!option) return { error: "Escolha a forma de entrega." }
  try {
    await storeFetch(`/store/carts/${await cartIdOrFail()}/shipping-methods`, { method: "POST", body: { option_id: option }, headers: await getAuthHeaders() })
  } catch (e) {
    return { error: msg(e, "Forma de entrega indisponível.") }
  }
  redirect("/checkout?etapa=pagamento")
}

export async function listPaymentProviders(regionId: string): Promise<{ id: string }[]> {
  const { payment_providers } = await storeFetch<{ payment_providers: { id: string }[] }>("/store/payment-providers", {
    query: { region_id: regionId },
    revalidate: false,
  })
  return payment_providers
}

export async function choosePayment(_: FormState, form: FormData): Promise<FormState> {
  const provider = s(form, "provider_id")
  if (!provider) return { error: "Escolha a forma de pagamento." }
  try {
    const cartId = await cartIdOrFail()
    const headers = await getAuthHeaders()
    const { cart } = await storeFetch<{ cart: HttpTypes.StoreCart }>(`/store/carts/${cartId}`, { query: { fields: "id,*payment_collection" }, headers, revalidate: false })
    let pcId = cart.payment_collection?.id
    if (!pcId) {
      const r = await storeFetch<{ payment_collection: { id: string } }>("/store/payment-collections", { method: "POST", body: { cart_id: cartId }, headers })
      pcId = r.payment_collection.id
    }
    await storeFetch(`/store/payment-collections/${pcId}/payment-sessions`, { method: "POST", body: { provider_id: provider }, headers })
  } catch (e) {
    return { error: msg(e, "Não foi possível iniciar o pagamento.") }
  }
  redirect("/checkout?etapa=revisao")
}

/** Finaliza: o Medusa confere estoque, preço e pagamento. Pedido criado → página de confirmação. */
export async function placeOrder(_: FormState): Promise<FormState> {
  let orderId: string
  try {
    const r = await storeFetch<{ type: "order" | "cart"; order?: { id: string }; error?: { message?: string } }>(
      `/store/carts/${await cartIdOrFail()}/complete`,
      { method: "POST", headers: await getAuthHeaders() }
    )
    if (r.type !== "order" || !r.order) return { error: msg(r.error, "O pagamento não foi aprovado. Revise os dados e tente de novo.") }
    orderId = r.order.id
  } catch (e) {
    return { error: msg(e, "Não foi possível finalizar o pedido.") }
  }
  await clearCartId()
  revalidatePath("/", "layout")
  redirect(`/pedido/confirmado/${orderId}`)
}
