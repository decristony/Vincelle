"use client"
import { orders, readAccount, resetAccount, writeAccount } from "../demo/account"

/** Demonstração: as mesmas funções da loja completa, guardando só neste navegador. */
export type FormState = { ok?: boolean; error?: string; fields?: Record<string, string> } | null
export type LookupState = { error?: string; order?: Record<string, unknown>; fields?: { number: string; email: string } } | null
const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim().slice(0, 120)

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email")
  if (email.toLowerCase() !== "user" || form.get("password") !== "user") return { error: "Use o usuário user e a senha user.", fields: { email } }
  writeAccount({ in: true })
  return { ok: true }
}
export const logout = async () => resetAccount()

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  writeAccount({ first_name: field(form, "first_name"), last_name: field(form, "last_name"), phone: field(form, "phone") })
  return { ok: true }
}

export async function addAddress(_: FormState, form: FormData): Promise<FormState> {
  const f = (n: string) => field(form, n)
  if (f("postal_code").replace(/\D/g, "").length !== 8) return { error: "Informe um CEP com 8 números.", fields: Object.fromEntries([...form.keys()].map((k) => [k, f(k)])) }
  writeAccount({ addresses: [...readAccount().addresses, {
    id: `end_${Date.now()}`, first_name: f("first_name"), last_name: f("last_name"), address_1: `${f("address_1")}, ${f("number")}`,
    address_2: [f("address_2"), f("district")].filter(Boolean).join(" — "), city: f("city"), province: f("province").toUpperCase(), postal_code: f("postal_code"),
  }] })
  return { ok: true }
}
export async function deleteAddress(id: string) {
  writeAccount({ addresses: readAccount().addresses.filter((a) => a.id !== id) })
}

export async function lookupOrder(_: LookupState, form: FormData): Promise<LookupState> {
  const fields = { number: field(form, "number"), email: field(form, "email") }
  const order = orders().find((o) => String(o.display_id) === fields.number.replace(/\D/g, "") && o.pessoa.email === fields.email.toLowerCase())
  return order ? { order, fields } : { error: "Pedido não encontrado. Confira o número e o e-mail.", fields }
}
