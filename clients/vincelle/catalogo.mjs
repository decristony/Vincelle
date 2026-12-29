// Catálogo de demonstração da Vincelle: 16 peças, categorias, looks, oferta e fotos da página inicial.
// Pode rodar de novo sem duplicar. Com o painel no ar:
// ADMIN_EMAIL=... ADMIN_PASSWORD=... node clients/vincelle/catalogo.mjs [--fotos]
import { readFile } from "node:fs/promises"

const API = process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000", DIR = new URL("./fotos/", import.meta.url), REFAZ = process.argv.includes("--fotos")
const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env
if (!email || !password) throw new Error("Informe ADMIN_EMAIL e ADMIN_PASSWORD do painel.")
const { token } = await (await fetch(`${API}/auth/user/emailpass`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) })).json()
if (!token) throw new Error("login do painel falhou")
const h = { authorization: `Bearer ${token}` }
const req = async (m, rota, body) => {
  const form = body instanceof FormData
  const r = await fetch(API + rota, { method: m, headers: form || !body ? h : { ...h, "content-type": "application/json" }, body: form ? body : body && JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`${m} ${rota}: ${r.status} ${JSON.stringify(j).slice(0, 500)}`)
  return j
}
const { stores } = await req("GET", "/admin/stores")
if (stores[0].name !== "Vincelle") throw new Error(`O painel aberto é da loja "${stores[0].name}".`)

const T = ["PP", "P", "M", "G", "GG"]
// n: fotos, e: estoque por tamanho, look: coleção, m: marcador na foto do look (x,y em %)
const P = [
  { h: "casaco-camelo", t: "Casaco Alameda", c: "Casacos", p: 2290, n: 4, e: [3, 5, 6, 4, 2], cor: "Camelo", hex: "#a8713f", look: "look-alameda", m: "60,62", novo: 1, d: "Casaco na altura do joelho, com lapela larga e dois botões.\n\nTem ombro marcado e bolso embutido na lateral. Fecha por cima de tricô sem apertar." },
  { h: "blazer-bronze", t: "Blazer Galeria", c: "Blazers", p: 1790, n: 3, e: [2, 4, 5, 3, 0], cor: "Bronze", hex: "#7d685b", look: "look-galeria", m: "50,32", novo: 1, d: "Gola larga que abre sobre os ombros e cintura marcada pela costura.\n\nO tecido tem brilho baixo, que muda com a luz. Faz conjunto com a Pantalona Galeria." },
  { h: "camisa-crua", t: "Camisa Varanda", c: "Camisas", p: 690, n: 3, e: [6, 8, 9, 7, 4], cor: "Cru", hex: "#e8e2d6", look: "look-galeria", d: "Camisa ampla, com bolso no peito e punho largo.\n\nUse fechada até em cima ou aberta sobre uma regata." },
  { h: "calca-caramelo", t: "Calça Mercado", c: "Calças e saias", p: 990, n: 3, e: [3, 6, 6, 5, 3], cor: "Caramelo", hex: "#a9713f", look: "look-mercado", m: "28,73", d: "Cintura alta, vinco na frente e perna reta que abre um pouco na barra.\n\nTem passante para cinto e bolso lateral. Faz conjunto com o Blazer Mercado." },
  { h: "trench", t: "Trench Plataforma", c: "Casacos", p: 2490, n: 3, e: [2, 3, 4, 3, 2], cor: "Areia escura", hex: "#8d7160", d: "Trench longo, abaixo do joelho, com pala nas costas e cinto do mesmo tecido.\n\nA manga é larga e cabe um blazer por baixo." },
  { h: "blazer-caramelo", t: "Blazer Mercado", c: "Blazers", p: 1590, n: 3, e: [3, 5, 5, 4, 2], cor: "Caramelo", hex: "#a9713f", look: "look-mercado", m: "47,44", d: "Blazer acinturado de um botão, com lapela de bico.\n\nA trama aparece de perto. Vai bem sobre jeans e fica completo com a Calça Mercado." },
  { h: "tricot-gola", t: "Tricô Inverno", c: "Tricôs", p: 790, n: 3, e: [5, 7, 8, 6, 3], cor: "Cinza quente", hex: "#8b8378", look: "look-alameda", d: "Gola alta dobrada e ponto fechado, com toque felpudo.\n\nCorte solto no corpo e justo no punho." },
  { h: "calca-pregas", t: "Calça Estúdio", c: "Calças e saias", p: 890, n: 3, e: [4, 6, 7, 5, 3], cor: "Cinza malva", hex: "#a0928c", look: "look-estudio", m: "33,64", novo: 1, d: "Cós franzido, pregas e perna bem larga.\n\nO tecido é leve e acompanha o passo. Dá para sentar o dia inteiro." },
  { h: "blazer-amplo", t: "Blazer Azulejo", c: "Blazers", p: 1690, n: 3, e: [0, 3, 4, 4, 3], cor: "Areia", hex: "#c0b3a1", d: "Blazer reto e comprido, com ombro largo e bolso com aba.\n\nServe de casaco leve ou de vestido curto, com cinto." },
  { h: "camisa-popeline", t: "Camisa Primeira Hora", c: "Camisas", p: 590, n: 2, e: [7, 9, 10, 8, 5], cor: "Branco", hex: "#f4f2ef", look: "look-estudio", m: "62,32", d: "Camisa branca de gola firme e punho que dobra sem desmontar.\n\nPode ir para dentro da calça ou com um nó na cintura." },
  { h: "casaco-longo", t: "Casaco Vento", c: "Casacos", p: 2690, de: 2190, n: 2, e: [2, 3, 3, 2, 0], cor: "Tabaco", hex: "#8b5637", d: "Casaco leve, sem botão, que chega à canela.\n\nA barra tem volume e se move quando você anda." },
  { h: "saia-lapis", t: "Saia Linha", c: "Calças e saias", p: 790, n: 2, e: [3, 5, 6, 5, 3], cor: "Malva", hex: "#7d6966", look: "look-alameda", d: "Saia lápis de cintura alta, com cinto forrado do mesmo tecido.\n\nA textura é miúda e o comprimento pede bota ou sapato fechado." },
  { h: "blazer-xadrez", t: "Blazer Telhado", c: "Blazers", p: 1690, de: 1390, n: 3, e: [2, 3, 4, 2, 2], cor: "Marrom xadrez", hex: "#4a352c", d: "Xadrez escuro e discreto, com dois botões e bolso com aba.\n\nO corte é reto, emprestado do guarda-roupa masculino." },
  { h: "blusa-pregas", t: "Blusa Botoeira", c: "Camisas", p: 890, n: 3, e: [3, 4, 5, 3, 2], cor: "Marfim", hex: "#d9c8a8", look: "look-mercado", d: "Pregas costuradas na frente e babado estreito em volta dos botões.\n\nO mesmo babado fecha o punho." },
  { h: "pantalona-bronze", t: "Pantalona Galeria", c: "Calças e saias", p: 1190, n: 3, e: [2, 4, 5, 4, 2], cor: "Bronze", hex: "#7d685b", look: "look-galeria", m: "49,74", d: "Perna larga desde o quadril e barra que cobre o sapato.\n\nTem o mesmo tecido de brilho baixo do Blazer Galeria." },
  { h: "tricot-tranca", t: "Tricô Trança", c: "Tricôs", p: 990, n: 2, e: [0, 0, 0, 0, 0], cor: "Palha", hex: "#cbb377", look: "look-estudio", d: "Tranças grossas, gola alta e manga ampla.\n\nÉ a peça mais pesada da coleção. Pede o resto do look bem simples." },
]
const LOOKS = [
  ["look-galeria", "Conjunto de galeria", "Blazer e pantalona no mesmo bronze. A camisa crua entra quando o blazer sai.", "Mulher de blazer e pantalona bronze numa galeria de arcos, com bolsa de mão"],
  ["look-estudio", "Camisa branca, calça larga", "O par mais simples da coleção. O tricô vai nos ombros quando esfria.", "Mulher sentada num banco alto, de camisa branca e calça cinza de pregas"],
  ["look-mercado", "Caramelo dos pés à cabeça", "Blazer e calça da mesma trama, com uma blusa clara para quebrar a cor.", "Mulher de óculos escuros sentada ao sol, de blazer e calça caramelo"],
  ["look-alameda", "Casaco de rua", "Um casaco comprido resolve o que estiver por baixo. Aqui, tricô e saia.", "Mulher de casaco camelo aberto numa rua de prédios antigos"],
]
const slug = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "-")
const CATS = ["Casacos", "Blazers", "Calças e saias", "Camisas", "Tricôs"]
const { product_categories: cats } = await req("GET", "/admin/product-categories?limit=100")
for (const [rank, name] of CATS.entries()) if (!cats.some((c) => c.name === name)) await req("POST", "/admin/product-categories", { name, handle: slug(name), is_active: true, rank })
const { collections } = await req("GET", "/admin/collections?limit=100")
for (const [handle, title] of LOOKS) if (!collections.some((c) => c.handle === handle)) collections.push((await req("POST", "/admin/collections", { title, handle })).collection)
const { sales_channels: [canal] } = await req("GET", "/admin/sales-channels?limit=1")
if (/^Default/.test(canal.name)) await req("POST", `/admin/sales-channels/${canal.id}`, { name: "Loja online", description: "" })

const { products: antes } = await req("GET", "/admin/products?limit=100&fields=handle")
if (P.some((p) => !antes.some((a) => a.handle === p.h))) {
  const L = ["Handle;Nome;Descrição;Status;Categoria;SKU;Opção 1 nome;Opção 1 valor;Opção 2 nome;Opção 2 valor;Preço;Estoque;Peso (g)"]
  // Ordem invertida: a vitrine mostra primeiro o cadastro mais novo
  P.map((p, i) => [p, String(i + 1).padStart(3, "0")]).reverse().forEach(([p, ref]) => T.forEach((t, k) => L.push([p.h, p.t, `"${p.d}"`, "publicado", p.c, `VC${ref}-${t}`, "Tamanho", t, "", "", `${p.p},00`, p.e[k], p.c === "Casacos" ? 1600 : 700].join(";"))))
  const f = new FormData()
  f.append("file", new Blob(["\ufeff" + L.join("\n")], { type: "text/csv" }), `vincelle-${Date.now()}.csv`)
  f.append("mode", "upsert")
  const { job } = await req("POST", "/admin/product-import", f)
  await req("POST", `/admin/product-import/${job.id}/confirm`)
  let j
  for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 1000)); j = (await req("GET", `/admin/product-import/${job.id}`)).import; if (/complet|fail|partial/.test(j.status)) break }
  console.log("importação:", j.status, "criados", j.created_products, "falhas", j.failed_products)
}

const foto = async (campo, nome) => { const f = new FormData(); f.append(campo, new Blob([await readFile(new URL(nome, DIR))], { type: "image/jpeg" }), nome); return f }
const promo = []
for (const [i, p] of P.entries()) {
  const { products: [x] } = await req("GET", `/admin/products?handle=${p.h}&fields=id,*images,*variants`)
  const dados = { metadata: { referencia: String(i + 1).padStart(3, "0"), cor: p.cor, cor_hex: p.hex, novo: p.novo ? "sim" : "", marcador: p.m ?? "" }, collection_id: collections.find((c) => c.handle === p.look)?.id ?? null }
  if (REFAZ || (x.images?.length ?? 0) < p.n) {
    const urls = []
    for (let n = 1; n <= p.n; n++) urls.push((await req("POST", "/admin/uploads", await foto("files", `${p.h}-${n}.jpg`))).files[0].url)
    Object.assign(dados, { images: urls.map((url) => ({ url })), thumbnail: urls[0] })
  }
  await req("POST", `/admin/products/${x.id}`, dados)
  if (p.de) for (const v of x.variants) promo.push({ variant_id: v.id, amount: p.de, currency_code: "brl" })
}
const { price_lists } = await req("GET", "/admin/price-lists?limit=50&fields=id,title")
if (!price_lists.some((l) => l.title === "Meia estação")) await req("POST", "/admin/price-lists", { title: "Meia estação", description: "Duas peças com preço de meia estação", type: "sale", status: "active", prices: promo })

const { published } = await req("GET", "/admin/storefront/appearance")
if (REFAZ || !published.banners?.some((b) => b.slot === "home-shift")) {
  const envia = async (n) => { const { image: { url, width, height } } = await req("POST", "/admin/storefront/banner-image", await foto("file", `${n}.jpg`)); return { url, width, height } }
  const banners = []
  for (const [i, [handle, title, subtitle, alt]] of LOOKS.entries()) banners.push({ id: handle, slot: "home-looks", image: await envia(`look-${i + 1}`), alt, link: `/colecao/${handle}`, title, subtitle, active: true })
  banners.push({ id: "craft-1", slot: "home-craft", image: await envia("atelie-1"), alt: "Mulher de trench com cinto, em detalhe da gola e da cintura", title: "Gola e cinto do mesmo tecido", active: true })
  banners.push({ id: "craft-2", slot: "home-craft", image: await envia("atelie-2"), alt: "Detalhe do bolso, do passante e do botão de um conjunto marrom", title: "Bolso embutido na costura", active: true })
  banners.push({ id: "shift-1", slot: "home-shift", image: await envia("blazer-amplo-1"), alt: "Mulher de blazer claro e amplo numa sala branca", active: true })
  banners.push({ id: "shift-2", slot: "home-shift", image: await envia("blazer-bronze-2"), alt: "Mulher de blazer bronze diante de uma parede de cobre", active: true })
  await req("POST", "/admin/storefront/appearance", { ...published, banners })
  const fim = await req("POST", "/admin/storefront/appearance/publish")
  console.log("aparência publicada, versão", fim.version, "fotos", fim.published.banners.length)
}
console.log("na loja:", (await req("GET", "/admin/products?limit=100&fields=handle")).products.length, "peças")
