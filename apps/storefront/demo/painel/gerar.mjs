/** Compila o painel de verdade (Medusa + telas da marca) para rodar sem servidor, em <site>/admin. */
import { cp, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import bundler from "@medusajs/admin-bundler"
import { build } from "vite"

const aqui = path.dirname(fileURLToPath(import.meta.url))
const backend = path.resolve(aqui, "../../../backend")

export async function gerarPainel({ base, obra }) {
  const saida = path.join(obra, "painel")
  const falso = path.join(aqui, "medusa-falso.ts")
  await build({
    configFile: false, logLevel: "error", root: aqui, publicDir: false,
    define: { __BASE__: JSON.stringify(base), "process.env": "{}" },
    resolve: { alias: { "@medusajs/framework/utils": falso, "@medusajs/medusa/core-flows": falso } },
    build: { outDir: path.join(obra, "painel-servidor"), emptyOutDir: true, lib: { entry: path.join(aqui, "servidor.ts"), formats: ["iife"], name: "PainelDemo", fileName: () => "servidor.js" } },
  })

  // admin-brand.ts usa __dirname (roda como CommonJS dentro do Medusa)
  globalThis.__dirname = backend
  const { adminBrand } = await import(pathToFileURL(path.join(backend, "admin-brand.ts")).href)
  // Textos que não valem na demonstração
  const TEXTOS = [
    ["Continuar com Email", "Entrar"],
    ["Números reais da loja no período escolhido.", "Pedidos inventados para a demonstração, no período escolhido."],
  ]
  const trocados = new Set()
  let entrada = 0
  const demo = {
    name: "vincelle-demo",
    enforce: "pre",
    transform(codigo) {
      const achou = TEXTOS.filter(([de]) => codigo.includes(de))
      if (achou.length) {
        achou.forEach(([de]) => trocados.add(de))
        return achou.reduce((s, [de, para]) => s.replaceAll(de, para), codigo)
      }
      if (!codigo.includes("z.string().email()") || !codigo.includes("email-pass-login")) return
      entrada++
      // Entrar com "admin", que não é um e-mail
      return codigo.replace("z.string().email()", "z.string().min(1)").replace('placeholder: t("fields.email")', 'placeholder: "Usuário"').replace('autoComplete: "email"', 'autoComplete: "off", autoCapitalize: "none"')
    },
    transformIndexHtml: () => [
      { tag: "script", attrs: { src: `${base}/admin/servidor.js` }, injectTo: "head-prepend" },
      { tag: "meta", attrs: { name: "robots", content: "noindex, nofollow" }, injectTo: "head" },
      { tag: "style", children: ".demo-faixa{position:fixed;z-index:60;left:50%;bottom:12px;transform:translateX(-50%);margin:0;padding:8px 14px;border-radius:12px;background:#161513;color:#fff;font-size:12.5px;line-height:1.35;text-align:center;width:max-content;max-width:calc(100vw - 24px)}.demo-faixa[hidden]{display:none}.demo-faixa button{padding:0 6px;margin-left:4px;font-size:17px;line-height:1;vertical-align:-1px;color:#fff}.demo-faixa a{color:#e0b9a6;text-decoration:underline;margin-left:4px}", injectTo: "head" },
    ],
  }
  const antes = process.cwd()
  process.chdir(backend)
  try {
    await bundler.build({
      path: `${base}/admin`, outDir: saida, // O cliente do Medusa só aceita endereço completo ou "/"; servidor.ts responde /admin/* e /auth/* antes da rede
      backendUrl: "/", sources: [path.join(backend, "src", "admin")], plugins: [],
      vite: () => ({ plugins: [...adminBrand("vincelle"), demo], build: { outDir: saida, emptyOutDir: true } }),
    })
  } finally { process.chdir(antes) }
  if (entrada !== 1 || trocados.size !== TEXTOS.length) throw new Error("A tela de entrada do painel mudou: ajuste demo/painel/gerar.mjs")
  await cp(path.join(obra, "painel-servidor", "servidor.js"), path.join(saida, "servidor.js"))
  return saida
}

/** Endereços internos do painel não existem como arquivo: o 404 devolve a pessoa para a tela certa. */
export async function ligar404(site, base) {
  const f = path.join(site, "404.html"), s = await readFile(f, "utf8")
  await writeFile(f, s.replace("<head>", `<head><script>if(location.pathname.indexOf(${JSON.stringify(`${base}/admin/`)})===0)location.replace(${JSON.stringify(`${base}/admin/?ir=`)}+encodeURIComponent(location.pathname+location.search))</script>`))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.env.BASE_PATH ?? "/Vincelle"
  const saida = await gerarPainel({ base, obra: path.resolve(aqui, "../../.demo") })
  await rm(path.join(aqui, "../site/admin"), { recursive: true, force: true })
  await cp(saida, path.join(aqui, "../site/admin"), { recursive: true })
  await ligar404(path.join(aqui, "../site"), base)
  console.log("Painel pronto: demo/site/admin")
}
