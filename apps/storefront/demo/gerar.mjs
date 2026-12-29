/**
 * Gera a demonstração estática da Vincelle (GitHub Pages) em apps/storefront/demo/site.
 * Copia a loja para .demo/, troca o que depende de servidor pelo que está em demo/src e exporta com o Next.
 * Uso: npm run demo -w apps/storefront            (BASE_PATH= para servir na raiz; padrão /Vincelle)
 */
import { execFile } from "node:child_process"
import { cp, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { promisify } from "node:util"
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import { deviceSizes, imageSizes } from "./larguras.ts"
import { gerarPainel, ligar404 } from "./painel/gerar.mjs"

const demo = path.dirname(fileURLToPath(import.meta.url))
const loja = path.dirname(demo)
const obra = path.join(loja, ".demo")
const base = process.env.BASE_PATH ?? "/Vincelle"
const url = process.env.SITE_URL ?? `https://decristony.github.io${base}`

/** Só fazem sentido com o servidor da loja. */
const FORA = [
  "app/api", "app/icon.tsx", "app/robots.ts", "app/sitemap.ts", "app/conta/cadastro", "app/pedido/confirmado",
  "components/checkout", "components/cart/coupon-form.tsx", "components/cart/summary.tsx",
  "lib/cart-lines.ts", "lib/medusa/checkout.ts", "lib/medusa/customer.ts", "lib/medusa/cookies.ts", "lib/cep.ts",
]

await rm(obra, { recursive: true, force: true })
await mkdir(obra)
await cp(path.join(loja, "src"), path.join(obra, "src"), { recursive: true, filter: (f) => !f.endsWith(".test.ts") })
for (const f of FORA) await rm(path.join(obra, "src", f), { recursive: true })
await cp(path.join(demo, "src"), path.join(obra, "src"), { recursive: true })
await cp(path.join(demo, "dados"), path.join(obra, "dados"), { recursive: true })
await cp(path.join(demo, "public"), path.join(obra, "public"), { recursive: true })
for (const f of ["next.config.ts", "larguras.ts", "carregador-de-fotos.ts"]) await cp(path.join(demo, f), path.join(obra, f))
await cp(path.join(loja, "postcss.config.mjs"), path.join(obra, "postcss.config.mjs"))

async function troca(arquivo, pares) {
  const f = path.join(obra, "src", arquivo)
  let s = await readFile(f, "utf8")
  for (const [de, para] of pares) {
    if (!s.includes(de)) throw new Error(`${arquivo} mudou, trecho não encontrado: ${de}`)
    s = s.replace(de, para)
  }
  await writeFile(f, s)
}
// Sem prévia do painel nem cookies no servidor
await troca("lib/appearance.ts", [
  ['import { cookies, draftMode } from "next/headers"\n', ""],
  ["(await draftMode()).isEnabled ? (await cookies()).get(PREVIEW_COOKIE)?.value : undefined", "undefined as string | undefined"],
])
// Endereços conhecidos na hora de gerar
await troca("app/produto/[handle]/page.tsx", [["type Props =", "export const dynamicParams = false\nexport const generateStaticParams = async () => (await listProducts({ limit: 200 })).products.map((p) => ({ handle: p.handle }))\n\ntype Props ="]])
await troca("app/[pagina]/page.tsx", [["type Props =", "export const dynamicParams = false\nexport const generateStaticParams = async () => (await getAppearance()).pages.map((p) => ({ pagina: p.handle }))\n\ntype Props ="], ["page.is_template ? { index: false, follow: true } : undefined", "{ index: false, follow: false }"]])
for (const f of ["components/app/app-nav.tsx", "components/app/favorite-button.tsx", "components/boutique/bag.tsx", "components/boutique/nav.tsx", "components/editorial/dock.tsx", "components/editorial/header.tsx", "components/layout/mobile-menu.tsx"]) {
  const s = await readFile(path.join(obra, "src", f), "utf8")
  await troca(f, [s.includes("import { usePathname, useRouter } from \"next/navigation\"")
    ? ['import { usePathname, useRouter } from "next/navigation"', 'import { useRouter } from "next/navigation"\nimport { usePathname } from "@/lib/demo/navigation"']
    : ['import { usePathname } from "next/navigation"', 'import { usePathname } from "@/lib/demo/navigation"']])
}

const tsconfig = JSON.parse(await readFile(path.join(loja, "tsconfig.json"), "utf8"))
tsconfig.include = ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"]
tsconfig.exclude = ["node_modules"]
await writeFile(path.join(obra, "tsconfig.json"), JSON.stringify(tsconfig, null, 2))
await writeFile(path.join(obra, "package.json"), JSON.stringify({ name: "vincelle-demo", private: true }))

// No navegador: ordenação sem o código do servidor, endereço com barra no fim e sem cupom
await troca("lib/search-params.ts", [['import type { SortKey } from "./medusa/catalog"\nimport { SORTS } from "./medusa/catalog"', 'import { SORTS, type SortKey } from "./sorts"']])
await troca("components/catalog/filters.tsx", [["@/lib/medusa/catalog", "@/lib/sorts"]])
// O endereço do GitHub é dividido com outras demonstrações: cada loja guarda os próprios favoritos
await troca("lib/favorites.ts", [['"sf_fav"', '"vincelle_fav"']])
// Capa: mural pronto em arquivo e tela de carregamento na página inicial da demonstração
await troca("components/editorial/wall.tsx", [['`/api/mural?t=${phone ? "p" : "g"}&v=${m.version}`', '`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/mural/${phone ? "p" : "g"}.webp?v=${m.version}`']])
await troca("components/editorial/opening.tsx", [['location.pathname!="/"', 'location.pathname!="${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/"']])
await troca("components/boutique/bag.tsx", [["Ver sacola e usar cupom", "Ver sacola"]])

// Entrada da demonstração: usuário e senha genéricos, sem cadastro
await troca("components/account/forms.tsx", [
  ['E-mail<input name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email}', 'Usuário<input name="email" autoComplete="off" autoCapitalize="none" required defaultValue={state?.fields?.email}'],
  ['autoComplete="current-password"', 'autoComplete="off"'],
  ['Ainda não tem conta? <Link href="/conta/cadastro" className="sf-link">Criar conta</Link>', 'Demonstração: entre com o usuário <strong>user</strong> e a senha <strong>user</strong>.'],
])
{
  // O cadastro fica só na loja completa
  const f = path.join(obra, "src", "components/account/forms.tsx"), s = await readFile(f, "utf8")
  const de = s.indexOf("export function RegisterForm"), ate = s.indexOf("export function ProfileForm")
  if (de < 0 || ate < de) throw new Error("components/account/forms.tsx mudou: cadastro não encontrado")
  await writeFile(f, (s.slice(0, de) + s.slice(ate)).replace("login, register, updateProfile", "login, updateProfile").replace('import Link from "next/link"\n', ""))
}

// O que a sacola precisa saber de cada variação
const { products, appearance } = JSON.parse(await readFile(path.join(demo, "dados", "loja.json"), "utf8"))
await writeFile(path.join(obra, "dados", "variacoes.json"), JSON.stringify(products.flatMap((p) => p.variants.map((v) => ({
  id: v.id, sku: v.sku, productId: p.id, title: p.title, variant: v.title, handle: p.handle, thumbnail: p.thumbnail, unit: v.calculated_price.calculated_amount,
  stock: !v.manage_inventory || v.allow_backorder ? 99 : Math.max(0, v.inventory_quantity ?? 0),
})))))
await writeFile(path.join(obra, "public", ".nojekyll"), "")
await writeFile(path.join(obra, "public", "manifest.webmanifest"), JSON.stringify({
  name: appearance.store_name, short_name: appearance.store_name, lang: "pt-BR", start_url: `${base}/`, scope: `${base}/`, display: "standalone",
  background_color: appearance.colors.header_bg, theme_color: appearance.colors.header_bg,
  icons: [192, 512].map((s) => ({ src: `${base}/icones/${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "any maskable" })),
}))

const fotos = path.join(obra, "public", "fotos")
await cp(path.join(demo, "fotos"), fotos, { recursive: true })
await Promise.all((await readdir(path.join(demo, "fotos"))).map(async (nome) => {
  const largura = Number(nome.match(/_(\d+)\.webp$/)[1])
  for (const w of [...imageSizes, ...deviceSizes].filter((w) => w < largura)) {
    await sharp(path.join(demo, "fotos", nome)).resize(w).webp({ quality: 86 }).toFile(path.join(fotos, nome.replace(".webp", `-${w}.webp`)))
  }
}))

const next = path.join(path.dirname(fileURLToPath(import.meta.resolve("next/package.json"))), "dist", "bin", "next")
// Loja e painel são compilados ao mesmo tempo
const painel = gerarPainel({ base, obra })
painel.catch(() => {})
await promisify(execFile)(process.execPath, [next, "build"], {
  cwd: obra, maxBuffer: 1e8,
  env: { ...process.env, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_BASE_PATH: base, NEXT_PUBLIC_BASE_URL: url, STORE_THEME: "vincelle" },
}).catch((e) => { throw new Error(`${e.stdout}\n${e.stderr}`) })
// No Windows, o Next 16.5 grava "__next.busca.__PAGE__.txt" como pastas ("__next.busca/__PAGE__.txt"); o navegador pede com pontos
async function achata(pasta) {
  for (const e of await readdir(pasta, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name === "_next") continue
    const aqui = path.join(pasta, e.name)
    if (!e.name.startsWith("__next.")) { await achata(aqui); continue }
    for (const f of await readdir(aqui, { recursive: true, withFileTypes: true })) {
      if (f.isFile()) await rename(path.join(f.parentPath, f.name), path.join(pasta, path.relative(pasta, path.join(f.parentPath, f.name)).split(path.sep).join(".")))
    }
    await rm(aqui, { recursive: true })
  }
}
await achata(path.join(obra, "out"))

await rm(path.join(demo, "site"), { recursive: true, force: true })
await cp(path.join(obra, "out"), path.join(demo, "site"), { recursive: true })
await cp(await painel, path.join(demo, "site", "admin"), { recursive: true })
await ligar404(path.join(demo, "site"), base)
console.log(`Pronto: demo/site (endereço ${url}/)`)
