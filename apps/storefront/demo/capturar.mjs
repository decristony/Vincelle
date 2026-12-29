/**
 * Fotografa o catálogo de uma loja rodando (produtos, categorias, aparência e fotos) para a demonstração estática.
 * Uso: MEDUSA_BACKEND_URL=http://localhost:9000 CHAVE=pk_... LOJA=http://localhost:8000 node demo/capturar.mjs
 * Com ADMIN_EMAIL e ADMIN_SENHA, captura também o painel (produtos, estoque, aparência; nunca clientes, pedidos ou usuários).
 * Chave, e-mail e senha só são usados na leitura e não vão para os arquivos.
 */
import { mkdir, readdir, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const aqui = path.dirname(fileURLToPath(import.meta.url))
const API = (process.env.MEDUSA_BACKEND_URL || "http://localhost:9000").replace(/\/$/, "")
const LOJA = (process.env.LOJA || "http://localhost:8000").replace(/\/$/, "")
if (!process.env.CHAVE) throw new Error("Informe CHAVE (chave publicável da loja).")

const ler = async (rota, q = {}) => {
  const r = await fetch(`${API}${rota}?${new URLSearchParams(q)}`, { headers: { "x-publishable-api-key": process.env.CHAVE } })
  if (!r.ok) throw new Error(`${rota}: ${r.status} ${await r.text()}`)
  return r.json()
}

/** Só os campos que a loja mostra */
const so = (o, ...campos) => Object.fromEntries(campos.map((c) => [c, o[c] ?? null]))

const { regions } = await ler("/store/regions", { fields: "id,name,currency_code,*countries" })
const regiao = regions.find((r) => r.countries?.some((c) => c.iso_2 === "br")) ?? regions[0]
const { products } = await ler("/store/products", {
  region_id: regiao.id, limit: 200,
  fields: "id,handle,title,subtitle,description,thumbnail,material,created_at,collection_id,*images,*options,*options.values,*variants,*variants.options,*variants.images,*variants.calculated_price,metadata,*collection,variants.inventory_quantity,variants.manage_inventory,variants.allow_backorder,*categories",
})
const { product_categories } = await ler("/store/product-categories", { fields: "id,name,handle,description,rank,parent_category_id", limit: 200 })
const { collections } = await ler("/store/collections", { fields: "id,title,handle", limit: 100 })
const { appearance } = await ler("/store/storefront/appearance")

const dados = {
  regions: [{ id: regiao.id, name: regiao.name, currency_code: regiao.currency_code, countries: [{ iso_2: "br" }] }],
  products: products.map((p) => ({
    ...so(p, "id", "handle", "title", "subtitle", "description", "thumbnail", "material", "created_at", "collection_id", "metadata"),
    collection: p.collection ? so(p.collection, "id", "title", "handle") : null,
    images: p.images.map((i) => so(i, "id", "url", "rank")),
    options: p.options.map((o) => ({ ...so(o, "id", "title"), values: o.values.map((v) => so(v, "value")) })),
    categories: p.categories.map((c) => so(c, "id", "name", "handle")),
    variants: p.variants.map((v) => ({
      ...so(v, "id", "title", "sku", "manage_inventory", "allow_backorder", "inventory_quantity"),
      options: v.options.map((o) => so(o, "option_id", "value")),
      images: (v.images ?? []).map((i) => so(i, "url")),
      calculated_price: so(v.calculated_price, "calculated_amount", "original_amount", "currency_code"),
    })),
  })),
  product_categories,
  collections,
  appearance,
}

/** Painel: só cadastro da loja. Pedidos e clientes da demonstração são inventados em dados/pedidos.ts. */
async function lerPainel() {
  const { token } = await (await fetch(`${API}/auth/user/emailpass`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_SENHA }) })).json()
  if (!token) throw new Error("Não entrou no painel: confira ADMIN_EMAIL e ADMIN_SENHA.")
  const ler = async (rota) => {
    const r = await fetch(API + rota, { headers: { authorization: `Bearer ${token}` } })
    if (!r.ok) throw new Error(`${rota}: ${r.status} ${await r.text()}`)
    return r.json()
  }
  const { products } = await ler("/admin/products?limit=200&fields=*categories,*shipping_profile,*sales_channels,*variants,*variants.prices,*variants.options,*variants.images")
  for (const p of products) {
    const { variants } = await ler(`/admin/products/${p.id}/variants?limit=100&fields=id,inventory_quantity,*inventory_items.inventory.location_levels`)
    p.variants = p.variants.map((v) => ({ ...v, ...variants.find((x) => x.id === v.id) }))
  }
  const [plist] = (await ler("/admin/price-lists?limit=1")).price_lists
  const ap = await ler("/admin/storefront/appearance")
  return {
    products,
    inventory_items: (await ler("/admin/inventory-items?limit=500")).inventory_items,
    product_categories: (await ler("/admin/product-categories?limit=200&fields=*category_children,*parent_category")).product_categories,
    collections: (await ler("/admin/collections?limit=100&fields=%2Bproducts.id")).collections,
    stores: (await ler("/admin/stores")).stores,
    regions: (await ler("/admin/regions?fields=*payment_providers,*countries")).regions,
    sales_channels: (await ler("/admin/sales-channels")).sales_channels,
    stock_locations: (await ler("/admin/stock-locations")).stock_locations,
    shipping_profiles: (await ler("/admin/shipping-profiles")).shipping_profiles,
    price_lists: plist ? [plist] : [],
    price_list_prices: plist ? (await ler(`/admin/price-lists/${plist.id}/prices?limit=100`)).prices : [],
    currencies: (await ler("/admin/currencies?code[0]=brl")).currencies,
    price_preferences: (await ler("/admin/price-preferences?attribute=currency_code&value[0]=brl")).price_preferences,
    appearance: { ...ap, history: [], has_unpublished_changes: false, draft: ap.published },
  }
}
const painel = process.env.ADMIN_EMAIL ? await lerPainel() : null
const limpo = (k, v) => (/^raw_|^deleted_at$/.test(k) || /_by$/.test(k) ? undefined : v)

// Cada foto vira um arquivo local com a largura no nome (o carregador de imagens usa esse número)
const pasta = path.join(aqui, "fotos")
await mkdir(pasta, { recursive: true })
for (const f of await readdir(pasta)) await rm(path.join(pasta, f))
// O nome técnico da loja de origem pode ser outro
dados.appearance.theme = "vincelle"
let texto = JSON.stringify(dados)
let textoPainel = JSON.stringify(painel, limpo)
const FOTO = /https?:\/\/[^"\\]+\.(?:webp|jpe?g|png|avif)/g
const urls = [...new Set([...(texto.match(FOTO) ?? []), ...(textoPainel.match(FOTO) ?? [])])]
for (const [i, url] of urls.entries()) {
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer())
  const { width } = await sharp(buf).metadata()
  const nome = `${String(i + 1).padStart(2, "0")}_${width}.webp`
  // Já em webp entra como está; o resto é convertido
  await writeFile(path.join(pasta, nome), /\.webp$/.test(url) ? buf : await sharp(buf).webp({ quality: 92 }).toBuffer())
  texto = texto.replaceAll(`"${url}"`, `"/fotos/${nome}"`)
  textoPainel = textoPainel.replaceAll(`"${url}"`, `"/fotos/${nome}"`)
}
if (/localhost|127\.0\.0\.1|@/.test(texto + textoPainel)) throw new Error("Sobrou endereço local ou e-mail nos dados.")
await mkdir(path.join(aqui, "dados"), { recursive: true })
await writeFile(path.join(aqui, "dados", "loja.json"), JSON.stringify(JSON.parse(texto), null, 1) + "\n")

if (painel) await writeFile(path.join(aqui, "dados", "painel.json"), textoPainel + "\n")

const icones = path.join(aqui, "public", "icones")
await mkdir(icones, { recursive: true })
for (const [rota, nome] of [["/icon", "aba"], ["/api/icone/180", "180"], ["/api/icone/192", "192"], ["/api/icone/512", "512"]]) {
  const r = await fetch(LOJA + rota)
  if (!r.ok) throw new Error(`${rota}: ${r.status}`)
  await writeFile(path.join(icones, `${nome}.png`), Buffer.from(await r.arrayBuffer()))
}
console.log(`${products.length} produtos, ${urls.length} fotos`)
