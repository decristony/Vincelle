"use client"
import { useSyncExternalStore } from "react"
import { criarPedidos, pessoas, type Endereco, type Peca } from "../../../dados/pedidos"
import variants from "../../../dados/variacoes.json"

/** Conta de demonstração: usuário "user", senha "user". Tudo fica só neste navegador. */
export type Account = { in: boolean; first_name: string; last_name: string; phone: string; addresses: Endereco[] }
const [me] = pessoas
export const EMAIL = me.email
const KEY = "vincelle-demo-conta"
const CHANGED = "vincelle:conta"
const START: Account = { in: false, first_name: me.first_name, last_name: me.last_name, phone: "", addresses: [me.address] }

let memory = ""
function raw() {
  try { return localStorage.getItem(KEY) ?? memory } catch { return memory }
}
let last: { text: string; value: Account } = { text: "", value: START }
export function readAccount(): Account {
  const text = raw()
  if (text !== last.text) {
    let value = START
    try { value = { ...START, ...JSON.parse(text) } } catch { /* volta ao começo */ }
    last = { text, value }
  }
  return last.value
}
export function writeAccount(change: Partial<Account>) {
  memory = JSON.stringify({ ...readAccount(), ...change })
  try { localStorage.setItem(KEY, memory) } catch { /* fica na memória */ }
  window.dispatchEvent(new Event(CHANGED))
}
/** Sair apaga o que foi digitado na demonstração. */
export function resetAccount() {
  memory = ""
  try { localStorage.removeItem(KEY) } catch { /* nada guardado */ }
  window.dispatchEvent(new Event(CHANGED))
}
function subscribe(cb: () => void) {
  window.addEventListener(CHANGED, cb)
  window.addEventListener("storage", cb)
  return () => { window.removeEventListener(CHANGED, cb); window.removeEventListener("storage", cb) }
}
/** `null` = o navegador ainda não leu a conta. */
export const useAccount = () => useSyncExternalStore<Account | null>(subscribe, readAccount, () => null)

let cache: ReturnType<typeof criarPedidos> | undefined
export const orders = () => (cache ??= criarPedidos(variants as Peca[]))
export const myOrders = () => orders().filter((o) => o.pessoa.id === me.id)
