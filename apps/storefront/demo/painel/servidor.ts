/**
 * Servidor de mentira do painel: responde no navegador o que a API do Medusa responderia.
 * Usa o cadastro capturado (dados/painel.json) e os pedidos inventados (dados/pedidos.ts).
 * O que a pessoa muda fica só na aba dela; ações não previstas respondem com um aviso claro.
 */
import painel from "../dados/painel.json"
import { criarPedidos, pessoas, type Pedido } from "../dados/pedidos"
import { summarize } from "../../../backend/src/lib/dashboard"
import { GET as relatorio } from "../../../backend/src/api/admin/reports/sales/route"

declare const __BASE__: string
const BASE = __BASE__, PAINEL = `${BASE}/admin`
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Obj = Record<string, any>
type Mudancas = { precos: Record<string, number>; produtos: Record<string, Obj>; pagos: string[]; aparencia?: Obj }

// O GitHub Pages só conhece /admin/: o 404 manda para cá com a tela pedida em ?ir=
const ir = new URLSearchParams(location.search).get("ir")
if (ir?.startsWith(`${PAINEL}/`)) history.replaceState(null, "", ir)

const guarda = (k: string, v?: string | null) => {
  try {
    if (v === undefined) return sessionStorage.getItem(k)
    if (v === null) sessionStorage.removeItem(k)
    else sessionStorage.setItem(k, v)
  } catch { /* sem armazenamento, vale até recarregar */ }
  return null
}
const FECHOU = "vincelle-demo-faixa", ENTROU = "vincelle-demo-painel", MUDOU = "vincelle-demo-mudancas"
let dentro = guarda(ENTROU) === "1"
let m: Mudancas = { precos: {}, produtos: {}, pagos: [] }
try { m = { ...m, ...JSON.parse(guarda(MUDOU) ?? "{}") } } catch { /* começa limpo */ }
const salva = () => guarda(MUDOU, JSON.stringify(m))

// Fotos: caminho completo, e miniatura leve nas listas
const dados: Obj = JSON.parse(JSON.stringify(painel), (k, v) => (typeof v !== "string" || !v.startsWith("/fotos/") ? v : BASE + (k === "thumbnail" ? mini(v) : v)))
function mini(v: string) {
  return Number(v.match(/_(\d+)\.webp$/)?.[1]) > 384 ? v.replace(".webp", "-384.webp") : v
}

const canal = dados.sales_channels[0], regiao = dados.regions[0]
const produtos = (): Obj[] => dados.products.map((p: Obj) => {
  const muda = m.produtos[p.id] ?? {}
  return {
    ...p, ...muda,
    collection: dados.collections.find((c: Obj) => c.id === (muda.collection_id === undefined ? p.collection_id : muda.collection_id)) ?? null,
    variants: p.variants.map((v: Obj) => (m.precos[v.id] === undefined ? v : { ...v, prices: v.prices.map((x: Obj) => (x.currency_code === "brl" ? { ...x, amount: m.precos[v.id] } : x)) })),
  }
})

const pecas = dados.products.flatMap((p: Obj) => p.variants.map((v: Obj) => {
  const oferta = dados.price_list_prices.find((x: Obj) => x.price_set?.variant?.id === v.id)
  return { id: v.id, sku: v.sku, title: p.title, variant: v.title, handle: p.handle, thumbnail: p.thumbnail, unit: oferta?.amount ?? v.prices[0].amount, productId: p.id }
}))
const pedidos = criarPedidos(pecas)

const cliente = (x: (typeof pessoas)[number]): Obj => {
  const criado = new Date(Date.now() - x.days * 86400000).toISOString()
  return { id: x.id, company_name: null, first_name: x.first_name, last_name: x.last_name, email: x.email, phone: null, metadata: null, has_account: x.account, created_at: criado, updated_at: criado, groups: [], addresses: [{ ...endereco(x), customer_id: x.id, address_name: null, is_default_shipping: true, is_default_billing: true }] }
}
const endereco = ({ address: a }: (typeof pessoas)[number]): Obj => ({ ...a, country_code: "br", company: null, phone: null, metadata: null })
const zeros = (...campos: string[]) => Object.fromEntries(campos.map((c) => [c, 0]))

/** Pedido no formato que a tela de detalhe do Medusa espera. */
function pedido(o: Pedido): Obj {
  const pago = o.payment_status === "captured" || m.pagos.includes(o.id), cancelado = o.status === "canceled", quando = o.created_at
  const enviado = o.fulfillment_status !== "not_fulfilled", entregue = o.fulfillment_status === "delivered"
  const depois = (h: number) => new Date(Math.min(Date.now(), new Date(quando).getTime() + h * 3600000)).toISOString()
  const pagamento = { id: `pay_${o.id}`, currency_code: "brl", provider_id: "pp_system_default", amount: o.total, data: {}, metadata: null, captured_at: pago ? depois(0) : null, canceled_at: cancelado ? depois(5) : null, created_at: quando, refunds: [], captures: pago ? [{ id: `cap_${o.id}`, amount: o.total, created_at: depois(0) }] : [], payment_collection_id: `col_${o.id}` }
  const itens = o.items.map((i, k) => {
    const p = dados.products.find((x: Obj) => x.id === i.productId), v = p.variants.find((x: Obj) => x.id === i.id), q = i.quantity
    return {
      id: `item_${o.id}_${k}`, title: i.title, subtitle: i.variant, thumbnail: i.thumbnail, variant_id: i.id, product_id: i.productId, product_title: i.title, product_handle: i.handle, product_collection: p.collection?.title ?? null,
      variant_sku: i.sku, variant_title: i.variant, requires_shipping: true, is_giftcard: false, is_discountable: true, is_tax_inclusive: false, is_custom_price: false, metadata: {}, created_at: quando, updated_at: quando, tax_lines: [], adjustments: [], compare_at_unit_price: null, unit_price: i.unit, quantity: q,
      ...zeros("discount_total", "discount_subtotal", "discount_tax_total", "tax_total", "original_tax_total", "return_requested_total", "return_received_total", "return_dismissed_total", "write_off_total"),
      subtotal: i.total, total: i.total, original_subtotal: i.total, original_total: i.total, refundable_total: pago ? i.total : 0, refundable_total_per_unit: pago ? i.unit : 0, fulfilled_total: enviado ? i.total : 0, shipped_total: enviado ? i.total : 0,
      detail: { id: `det_${o.id}_${k}`, version: 1, metadata: {}, order_id: o.id, item_id: `item_${o.id}_${k}`, unit_price: i.unit, compare_at_unit_price: null, quantity: q, fulfilled_quantity: enviado ? q : 0, shipped_quantity: enviado ? q : 0, delivered_quantity: entregue ? q : 0, ...zeros("return_requested_quantity", "return_received_quantity", "return_dismissed_quantity", "written_off_quantity") },
      variant: { ...v, product: { ...p, variants: undefined }, inventory_items: (v.inventory_items ?? []).map((x: Obj) => ({ ...x, required_quantity: 1 })) },
    }
  })
  const pend = pago || cancelado ? 0 : o.total
  return {
    id: o.id, display_id: o.display_id, custom_display_id: null, status: o.status, created_at: quando, updated_at: quando, canceled_at: cancelado ? depois(5) : null, email: o.pessoa.email, currency_code: "brl", metadata: null, version: 1, region_id: regiao.id, customer_id: o.pessoa.id, sales_channel_id: canal.id,
    ...zeros("credit_line_total", "item_tax_total", "original_item_tax_total", "item_discount_total", "original_tax_total", "discount_total", "discount_subtotal", "shipping_tax_total", "original_shipping_tax_total", "shipping_discount_total", "tax_total"),
    total: o.total, original_total: o.total, item_total: o.subtotal, item_subtotal: o.subtotal, subtotal: o.total, shipping_total: o.shipping_total, shipping_subtotal: o.shipping_total, refundable_total: pago ? o.total : 0,
    summary: { paid_total: pago ? o.total : 0, transaction_total: pago ? o.total : 0, refunded_total: 0, accounting_total: o.total, credit_line_total: 0, pending_difference: pend, current_order_total: o.total, original_order_total: o.total },
    payment_status: pago ? "captured" : o.payment_status, fulfillment_status: o.fulfillment_status, order_change: null, items: itens, credit_lines: [], promotions: [], transactions: [],
    customer: { ...cliente(o.pessoa), addresses: undefined }, sales_channel: canal, region: { id: regiao.id, automatic_taxes: true }, shipping_address: endereco(o.pessoa), billing_address: endereco(o.pessoa),
    shipping_methods: [{ id: `envio_${o.id}`, name: o.shipping_total ? "Entrega padrão" : "Entrega grátis", description: null, is_tax_inclusive: false, shipping_option_id: "so_demo", data: {}, metadata: null, created_at: quando, tax_lines: [], adjustments: [], amount: o.shipping_total, order_id: o.id, detail: { return_id: null, exchange_id: null, claim_id: null }, subtotal: o.shipping_total, total: o.shipping_total, original_total: o.shipping_total, ...zeros("discount_total", "tax_total") }],
    payment_collections: [{ id: `col_${o.id}`, currency_code: "brl", completed_at: pago ? depois(0) : null, status: cancelado ? "canceled" : pago ? "completed" : "authorized", metadata: null, created_at: quando, amount: o.total, authorized_amount: o.total, captured_amount: pago ? o.total : 0, refunded_amount: 0, payment_sessions: [], payments: [pagamento] }],
    fulfillments: enviado ? [{ id: `ful_${o.id}`, location_id: dados.stock_locations[0].id, provider_id: "manual_manual", packed_at: depois(20), shipped_at: depois(26), delivered_at: entregue ? depois(96) : null, canceled_at: null, created_at: depois(20), requires_shipping: true, data: {}, metadata: null, shipping_option: { id: "so_demo", name: "Entrega padrão", service_zone: { fulfillment_set: { type: "shipping" } } }, items: itens.map((i) => ({ id: `fi_${i.id}`, title: i.title, sku: i.variant_sku, quantity: i.quantity, line_item_id: i.id, inventory_item_id: null })), labels: o.tracking.map((t) => ({ id: `eti_${o.id}`, tracking_number: t.code, tracking_url: "", label_url: "" })) }] : [],
  }
}

const usuario = { id: "user_demo", first_name: "Admin", last_name: "Demonstração", email: "admin@exemplo.com", avatar_url: null, metadata: null, created_at: "2026-12-28T12:00:00.000Z", updated_at: "2026-12-28T12:00:00.000Z" }
const aparencia = (): Obj => {
  const a = { ...dados.appearance, ...m.aparencia }
  return { ...a, has_unpublished_changes: JSON.stringify(a.draft) !== JSON.stringify(a.published) }
}

const LISTAS: Record<string, () => Obj[]> = {
  products: produtos,
  "product-variants": () => produtos().flatMap((p) => p.variants.map((v: Obj) => ({ ...v, product: { ...p, variants: undefined } }))),
  orders: () => pedidos.map(pedido),
  customers: () => pessoas.map(cliente),
  users: () => [usuario],
  "product-categories": () => dados.product_categories,
  collections: () => dados.collections.map((c: Obj) => ({ ...c, products: produtos().filter((p) => p.collection?.id === c.id).map((p) => ({ id: p.id })) })),
  "inventory-items": () => dados.inventory_items,
  stores: () => dados.stores,
  regions: () => dados.regions,
  "sales-channels": () => dados.sales_channels,
  "stock-locations": () => dados.stock_locations,
  "shipping-profiles": () => dados.shipping_profiles,
  "price-lists": () => dados.price_lists,
  currencies: () => dados.currencies,
  "price-preferences": () => dados.price_preferences,
}
const UM: Record<string, string> = { "product-categories": "product_category", currencies: "currency" }
const chave = (r: string) => r.replaceAll("-", "_")
const singular = (r: string) => UM[r] ?? chave(r).replace(/ies$/, "y").replace(/s$/, "")
const plano = (s: unknown) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
const FORA = new Set(["limit", "offset", "order", "fields", "q", "is_giftcard", "include_descendants_tree", "include_ancestors_tree", "version", "attribute"])

function lista(nome: string, itens: Obj[], q: URLSearchParams) {
  const busca = plano(q.get("q"))
  if (busca) itens = itens.filter((x) => plano([x.title, x.name, x.email, x.first_name, x.last_name, x.sku, x.handle, x.display_id, ...(x.variants ?? []).map((v: Obj) => v.sku)].join(" ")).includes(busca))
  const filtros = new Map<string, string[]>()
  for (const [k, v] of q) {
    const campo = k.replace(/\[\d*\]$/, "")
    if (!FORA.has(campo)) filtros.set(campo, [...(filtros.get(campo) ?? []), v])
  }
  for (const [campo, vals] of filtros) {
    const data = campo.match(/^(\w+)\[\$(gte|lte|gt|lt)\]$/)
    if (data) itens = itens.filter((x) => { const a = +new Date(x[data[1]]), b = +new Date(vals[0]); return data[2][0] === "g" ? a >= b : a <= b })
    else if (campo === "category_id") itens = itens.filter((x) => x.categories?.some((c: Obj) => vals.includes(c.id)))
    else if (campo === "sales_channel_id" || campo === "region_id") continue
    else itens = itens.filter((x) => !(campo in x) || vals.includes(String(x[campo])))
  }
  const ordem = q.get("order")
  if (ordem) {
    const campo = ordem.replace(/^-/, ""), sinal = ordem[0] === "-" ? -1 : 1
    itens = [...itens].sort((a, b) => sinal * (typeof a[campo] === "number" ? a[campo] - b[campo] : String(a[campo] ?? "").localeCompare(String(b[campo] ?? ""), "pt-BR")))
  }
  const offset = Number(q.get("offset") ?? 0), limit = Number(q.get("limit") ?? 50)
  return { [chave(nome)]: itens.slice(offset, offset + limit), count: itens.length, offset, limit }
}

class Aviso extends Error { constructor(public status: number, message: string) { super(message) } }
const SO_COMPLETA = "Demonstração: esta ação só funciona na loja completa."

const acha = (nome: string, id: string) => {
  const x = LISTAS[nome]?.().find((i) => (i.id ?? i.code) === id)
  if (!x) throw new Aviso(404, "Não encontrado na demonstração.")
  return x
}

function ler(p: string[], q: URLSearchParams): Obj {
  const [r, id, sub, subId] = p
  if (r === "users" && id === "me") return { user: usuario }
  if (r === "feature-flags") return { feature_flags: { backend_hmr: false, caching: false, index_engine: false, view_configurations: false } }
  if (r === "modules") return { modules: ["product", "order", "customer", "inventory", "stock_location", "sales_channel", "store", "region", "pricing", "promotion", "productImport", "storefrontSettings"].map((key) => ({ key })) }
  if (r === "layouts" && id !== "configurations") return { personal_configuration: null, default_configuration: null, active_scope: "default" }
  if (r === "layouts") return { layout_configurations: [], count: 0, offset: 0, limit: 1 }
  if (r === "storefront") return aparencia()
  if (r === "product-import-mappings") return { mappings: [] }
  if (r === "product-import") return { imports: [] }
  if (r === "dashboard") {
    const days = [7, 30, 90].includes(Number(q.get("days"))) ? Number(q.get("days")) : 30, now = new Date(), desde = now.getTime() - days * 86400000
    const nome = new Map<string, Obj>(dados.products.flatMap((x: Obj) => x.variants.map((v: Obj) => [v.id, { p: x, v }])))
    const baixo = [...nome.values()].map(({ p: x, v }) => ({ sku: v.sku, product_id: x.id, product_title: x.title, variant_title: v.title, available: v.inventory_quantity ?? 0 })).filter((x) => x.available <= 5).sort((a, b) => a.available - b.available)
    const st = produtos().map((x) => x.status)
    return {
      period: { days, since: new Date(desde).toISOString(), until: now.toISOString() }, currency: "brl", truncated: false,
      ...summarize(LISTAS.orders().filter((o) => +new Date(o.created_at) >= desde) as Parameters<typeof summarize>[0], { days, now, tz: "America/Sao_Paulo" }),
      low_stock: { threshold: 5, count: baixo.length, items: baixo.slice(0, 10) },
      catalog: { published: st.filter((s) => s === "published").length, draft: st.filter((s) => s === "draft").length },
    }
  }
  if (!id) return lista(r, LISTAS[r]?.() ?? [], q)
  if (r === "products" && sub === "variants") {
    const vs = acha(r, id).variants
    return subId ? { variant: vs.find((v: Obj) => v.id === subId) } : lista("variants", vs, q)
  }
  if (r === "price-lists" && sub === "prices") return lista("prices", dados.price_list_prices, q)
  if (r === "orders" && sub === "preview") return { order: acha(r, id) }
  if (r === "orders" && sub === "changes") return { order_changes: [] }
  if (r === "orders" && sub === "line-items") return { order_items: [] }
  if (r === "inventory-items" && sub === "location-levels") return lista("inventory_levels", acha(r, id).location_levels, q)
  if (sub) return lista(sub, [], q)
  return { [singular(r)]: acha(r, id) }
}

const CAMPOS = ["title", "subtitle", "handle", "description", "material", "status", "discountable", "collection_id"]
function mudar(metodo: string, p: string[], corpo: Obj): Obj {
  const [r, id, sub, x] = p
  if (metodo === "POST" && r === "products" && id && !sub) {
    // Só o que a demonstração sabe guardar; o resto avisa em vez de fingir
    const atual = acha(r, id), vazio = (v: unknown) => v == null || v === "" || (typeof v === "object" && !Object.keys(v).length)
    if (Object.keys(corpo).some((k) => !CAMPOS.includes(k) && !vazio(corpo[k]) && JSON.stringify(corpo[k]) !== JSON.stringify(atual[k]))) throw new Aviso(400, SO_COMPLETA)
    m.produtos[id] = { ...m.produtos[id], ...Object.fromEntries(CAMPOS.filter((k) => k in corpo).map((k) => [k, corpo[k]])) }
    salva()
    return { product: acha(r, id) }
  }
  if (metodo === "POST" && r === "products" && sub === "variants" && x === "batch" && corpo.update && !corpo.create && !corpo.delete) {
    for (const v of corpo.update) {
      const preco = v.prices?.find((k: Obj) => k.currency_code === "brl")?.amount
      if (typeof preco === "number") m.precos[v.id] = preco
    }
    salva()
    return { created: [], updated: acha("products", id).variants, deleted: { ids: [], object: "variant", deleted: true } }
  }
  if (metodo === "POST" && r === "payments" && sub === "capture") {
    const o = id.replace(/^pay_/, "")
    m.pagos.push(o)
    salva()
    return { payment: acha("orders", o).payment_collections[0].payments[0] }
  }
  if (r === "storefront" && id === "appearance" && metodo === "POST") {
    const a = aparencia()
    if (!sub) m.aparencia = { ...m.aparencia, draft: corpo }
    else if (sub === "publish") m.aparencia = { draft: a.draft, published: a.draft, version: a.version + 1, published_at: new Date().toISOString() }
    else if (sub === "discard") m.aparencia = { ...m.aparencia, draft: a.published }
    else if (sub === "preview-token") return { preview_url: `${location.origin}${BASE}/` }
    else throw new Aviso(400, SO_COMPLETA)
    salva()
    return aparencia()
  }
  throw new Aviso(400, SO_COMPLETA)
}

function responder(metodo: string, url: URL, corpo: Obj): Obj {
  const p = url.pathname.split("/").map(decodeURIComponent).filter(Boolean)
  if (p[0] === "auth") {
    if (p[1] === "user" && p[2] === "providers") return { providers: [{ id: "emailpass", identifier: "emailpass", display_name: "Email/Password Authentication", flow: "credentials" }] }
    if (p[1] === "user" && p[2] === "emailpass" && metodo === "POST" && !p[3]) {
      if (plano(corpo.email).trim() !== "admin" || corpo.password !== "admin") throw new Aviso(401, "Use o usuário admin e a senha admin.")
      return { token: "demonstracao" }
    }
    if (p[1] === "session" && metodo === "POST") { dentro = true; guarda(ENTROU, "1"); return { user: usuario } }
    if (p[1] === "session" && metodo === "DELETE") { dentro = false; guarda(ENTROU, null); return { success: true } }
    if (p[1] === "mfa") return { mfa_factors: [] }
    throw new Aviso(400, SO_COMPLETA)
  }
  if (p[0] === "cloud") return { enabled: false }
  if (!dentro) throw new Aviso(401, "Unauthorized")
  return metodo === "GET" ? ler(p.slice(1), url.searchParams) : mudar(metodo, p.slice(1), corpo)
}

const rede = window.fetch.bind(window)
window.fetch = async (alvo, init) => {
  const pedida = new Request(alvo instanceof Request ? alvo : new URL(String(alvo), location.href), init), url = new URL(pedida.url)
  if (url.origin !== location.origin || !/^\/(admin|auth|cloud)\//.test(url.pathname)) return rede(alvo, init)
  await new Promise((r) => setTimeout(r, 90))
  let status = 200, corpo: Obj
  try {
    const texto = /json/.test(pedida.headers.get("content-type") ?? "") ? await pedida.text() : ""
    corpo = responder(pedida.method, url, texto ? JSON.parse(texto) : {})
  } catch (e) {
    status = e instanceof Aviso ? e.status : 500
    corpo = { type: "not_allowed", message: (e as Error).message }
    if (status === 500) console.error("Demonstração do painel:", pedida.method, url.pathname, e)
  }
  return new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } })
}

/** Arquivos para baixar: o relatório de vendas é gerado aqui; os outros só existem no servidor. */
document.addEventListener("click", (e) => {
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
  if (!a || !/^\/admin\/(reports\/sales|product-import-templates\/.+|product-import\/[^/]+\/errors)$/.test(new URL(a.href).pathname)) return
  e.preventDefault()
  e.stopPropagation()
  const url = new URL(a.href)
  if (!url.pathname.endsWith("/reports/sales")) return alert(SO_COMPLETA)
  let nome = "vendas.csv"
  void relatorio({ query: Object.fromEntries(url.searchParams), scope: LISTAS.orders() } as never, {
    setHeader: (k: string, v: string) => { nome = v.match(/filename="(.+)"/)?.[1] ?? nome },
    send: (texto: string) => {
      const link = document.createElement("a")
      link.href = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }))
      link.download = nome
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 5000)
    },
  } as never).catch((x: Error) => alert(x.message))
}, true)

/** Faixa pequena: na entrada mostra o acesso; dentro, lembra que nada é gravado de verdade e pode ser fechada. */
addEventListener("DOMContentLoaded", () => {
  const faixa = document.createElement("p")
  faixa.className = "demo-faixa"
  const pinta = () => {
    const login = location.pathname.replace(/\/$/, "").endsWith("/admin/login")
    if (faixa.dataset.login === String(login)) return
    faixa.dataset.login = String(login)
    faixa.hidden = !login && guarda(FECHOU) === "1"
    faixa.innerHTML = login ? `Demonstração: usuário <b>admin</b>, senha <b>admin</b>. <a href="${BASE}/">Ver a loja</a>` : `As mudanças ficam só nesta aba. <a href="${BASE}/">Ver a loja</a> <button type="button" aria-label="Fechar aviso">×</button>`
  }
  faixa.addEventListener("click", (e) => { if ((e.target as Element).closest("button")) { faixa.hidden = true; guarda(FECHOU, "1") } })
  document.body.append(faixa)
  pinta()
  setInterval(pinta, 400)
})
