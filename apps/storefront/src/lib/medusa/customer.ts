"use server"

import type { HttpTypes } from "@medusajs/types"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { storeFetch } from "./client"
import { clearAuthToken, getAuthHeaders, getCartId, setAuthToken } from "./cookies"
import type { FormState } from "./checkout"

export type Customer = HttpTypes.StoreCustomer

const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max)

export async function getCustomer(): Promise<Customer | null> {
  const headers = await getAuthHeaders()
  if (!headers.authorization) return null
  try {
    const { customer } = await storeFetch<{ customer: Customer }>("/store/customers/me", {
      query: { fields: "id,email,first_name,last_name,phone,*addresses" },
      headers,
      revalidate: false,
    })
    return customer
  } catch {
    return null
  }
}

/** Vincula o carrinho atual ao cliente que acabou de entrar. */
async function attachCart() {
  const id = await getCartId()
  if (!id) return
  await storeFetch(`/store/carts/${id}/customer`, { method: "POST", headers: await getAuthHeaders() }).catch(() => undefined)
}

function safeNext(v: string) {
  return /^\/(?!\/)[\w\-/?=&%.]*$/.test(v) ? v : "/conta"
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = s(form, "email").toLowerCase()
  const password = String(form.get("password") ?? "")
  if (!email || !password) return { error: "Informe e-mail e senha.", fields: { email } }
  try {
    const { token } = await storeFetch<{ token: string }>("/auth/customer/emailpass", { method: "POST", body: { email, password } })
    await setAuthToken(token)
    await attachCart()
  } catch {
    // Mesma mensagem para e-mail inexistente e senha errada
    return { error: "E-mail ou senha incorretos.", fields: { email } }
  }
  revalidatePath("/", "layout")
  redirect(safeNext(s(form, "next")))
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const fields = { email: s(form, "email").toLowerCase(), first_name: s(form, "first_name"), last_name: s(form, "last_name"), phone: s(form, "phone", 30) }
  const password = String(form.get("password") ?? "")
  if (!fields.first_name || !fields.last_name) return { error: "Informe nome e sobrenome.", fields }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return { error: "E-mail inválido.", fields }
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres.", fields }
  if (form.get("terms") !== "on") return { error: "Para criar a conta, aceite os termos de uso e a política de privacidade.", fields }
  try {
    const { token } = await storeFetch<{ token: string }>("/auth/customer/emailpass/register", { method: "POST", body: { email: fields.email, password } })
    await storeFetch("/store/customers", {
      method: "POST",
      body: { email: fields.email, first_name: fields.first_name, last_name: fields.last_name, phone: fields.phone.replace(/\D/g, "") || undefined },
      headers: { authorization: `Bearer ${token}` },
    })
    const login = await storeFetch<{ token: string }>("/auth/customer/emailpass", { method: "POST", body: { email: fields.email, password } })
    await setAuthToken(login.token)
    await attachCart()
  } catch (e) {
    const m = (e as { message?: string }).message ?? ""
    return { error: /exist/i.test(m) ? "Já existe uma conta com este e-mail. Entre com sua senha." : "Não foi possível criar a conta.", fields }
  }
  revalidatePath("/", "layout")
  redirect("/conta")
}

export async function logout() {
  await clearAuthToken()
  revalidatePath("/", "layout")
  redirect("/")
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const fields = { first_name: s(form, "first_name"), last_name: s(form, "last_name"), phone: s(form, "phone", 30) }
  if (!fields.first_name || !fields.last_name) return { error: "Informe nome e sobrenome.", fields }
  try {
    await storeFetch("/store/customers/me", { method: "POST", body: { ...fields, phone: fields.phone.replace(/\D/g, "") || null }, headers: await getAuthHeaders() })
  } catch {
    return { error: "Não foi possível salvar.", fields }
  }
  revalidatePath("/conta")
  return { ok: true }
}

export async function addAddress(_: FormState, form: FormData): Promise<FormState> {
  const f = Object.fromEntries(["first_name", "last_name", "phone", "postal_code", "address_1", "number", "address_2", "district", "city", "province"].map((k) => [k, s(form, k)]))
  if (!f.first_name || !f.address_1 || !f.number || !f.city || f.postal_code.replace(/\D/g, "").length !== 8 || !/^[A-Za-z]{2}$/.test(f.province)) {
    return { error: "Preencha nome, CEP, rua, número, cidade e UF.", fields: f }
  }
  try {
    await storeFetch("/store/customers/me/addresses", {
      method: "POST",
      body: {
        first_name: f.first_name,
        last_name: f.last_name,
        phone: f.phone.replace(/\D/g, ""),
        postal_code: f.postal_code.replace(/\D/g, "").replace(/^(\d{5})(\d{3})$/, "$1-$2"),
        address_1: `${f.address_1}, ${f.number}`,
        address_2: [f.address_2, f.district].filter(Boolean).join(" — "),
        city: f.city,
        province: f.province.toUpperCase(),
        country_code: "br",
      },
      headers: await getAuthHeaders(),
    })
  } catch {
    return { error: "Não foi possível salvar o endereço.", fields: f }
  }
  revalidatePath("/conta")
  return { ok: true }
}

export async function deleteAddress(id: string) {
  await storeFetch(`/store/customers/me/addresses/${encodeURIComponent(id)}`, { method: "DELETE", headers: await getAuthHeaders() })
  revalidatePath("/conta")
}

export async function listOrders(): Promise<HttpTypes.StoreOrder[]> {
  const headers = await getAuthHeaders()
  if (!headers.authorization) return []
  const { orders } = await storeFetch<{ orders: HttpTypes.StoreOrder[] }>("/store/orders", {
    query: { fields: "id,display_id,created_at,status,total,currency_code,payment_status,fulfillment_status,*items", order: "-created_at", limit: 50 },
    headers,
    revalidate: false,
  })
  return orders
}

export async function getOrder(id: string): Promise<HttpTypes.StoreOrder | null> {
  try {
    const { order } = await storeFetch<{ order: HttpTypes.StoreOrder }>(`/store/orders/${encodeURIComponent(id)}`, {
      query: { fields: "id,display_id,email,created_at,status,total,subtotal,shipping_total,discount_total,tax_total,currency_code,payment_status,fulfillment_status,*items,*shipping_address,*shipping_methods" },
      headers: await getAuthHeaders(),
      revalidate: false,
    })
    return order
  } catch {
    return null
  }
}

export type LookupState = { error?: string; order?: Record<string, unknown>; fields?: { number: string; email: string } } | null

export async function lookupOrder(_: LookupState, form: FormData): Promise<LookupState> {
  const number = s(form, "number", 20)
  const email = s(form, "email").toLowerCase()
  const fields = { number, email }
  if (!number || !email) return { error: "Informe o número do pedido e o e-mail.", fields }
  try {
    const { order } = await storeFetch<{ order: Record<string, unknown> }>("/store/order-lookup", { method: "POST", body: { number, email } })
    return { order, fields }
  } catch {
    return { error: "Pedido não encontrado. Confira o número e o e-mail usado na compra.", fields }
  }
}
