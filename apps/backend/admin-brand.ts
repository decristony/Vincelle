import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

/**
 * Marca do cliente no painel: cores, fonte, logotipo no login e marca d'água atrás das telas.
 * Vem de clients/<STORE_CLIENT>/admin.json. Sem o arquivo, o painel fica como o Medusa entrega.
 */
export type AdminBrand = {
  name: string
  logo: string
  symbol: string
  font?: { family: string; file: string }
  language?: string
  /** Foto de textura (tecido, papel) no fundo do login e do menu. Liga também os degradês e o vidro. */
  texture?: string
  colors: Record<"primary" | "primary_dark" | "background" | "hover" | "highlight" | "text" | "muted", string>
}

const HEX = /^#[0-9a-f]{6}$/i
const COLORS = ["primary", "primary_dark", "background", "hover", "highlight", "text", "muted"] as const

export function readBrand(client: string | undefined, root = join(__dirname, "../../clients")) {
  if (!client || !/^[a-z0-9-]+$/.test(client)) return null
  const dir = join(root, client), file = join(dir, "admin.json")
  if (!existsSync(file)) return null
  const brand = JSON.parse(readFileSync(file, "utf8")) as AdminBrand
  for (const c of COLORS) if (!HEX.test(brand.colors?.[c] ?? "")) throw new Error(`${file}: cor "${c}" ausente ou fora do formato #rrggbb`)
  return { brand, dir }
}

const dataUri = (path: string, type: string) => `url("data:${type};base64,${readFileSync(path).toString("base64")}")`

export function brandCss({ brand, dir }: { brand: AdminBrand; dir: string }) {
  const c = brand.colors
  const logo = dataUri(join(dir, brand.logo), "image/svg+xml")
  const font = brand.font
  const texture = brand.texture ? dataUri(join(dir, brand.texture), "image/webp") : null
  return `
${font ? `@font-face{font-family:"${font.family}";src:${dataUri(join(dir, font.file), "font/woff2")} format("woff2");font-weight:100 900;font-display:swap}
html body :not(code):not(pre):not(kbd){font-family:"${font.family}",Inter,system-ui,sans-serif}` : ""}
html:root{--buttons-inverted:0 1px 2px ${c.text}4d,0 0 0 1px ${c.primary_dark};--buttons-inverted-focus:0 0 0 1px ${c.primary_dark},0 0 0 2px #fff,0 0 0 4px ${c.primary}99;--button-inverted:${c.primary};--button-inverted-hover:${c.primary_dark};--button-inverted-pressed:${c.primary_dark};--bg-interactive:${c.primary};--fg-interactive:${c.primary};--fg-interactive-hover:${c.primary_dark};
--borders-interactive-with-active:0 0 0 4px ${c.primary}33,0 0 0 1px ${c.primary};--borders-interactive-with-shadow:0 1px 2px ${c.text}40,0 0 0 1px ${c.primary};--borders-interactive-with-focus:0 0 0 1px ${c.primary},0 0 0 2px #fff,0 0 0 4px ${c.primary}99}
html:root:not(.dark){--bg-subtle:${c.background};--bg-subtle-hover:${c.hover};--bg-subtle-pressed:${c.highlight};--bg-base-hover:${c.hover};--bg-base-pressed:${c.highlight};--bg-component:${c.background};--bg-component-hover:${c.hover};--bg-component-pressed:${c.highlight};--bg-field:${c.background};--bg-field-hover:${c.hover};--bg-highlight:${c.hover};--bg-highlight-hover:${c.highlight};--fg-base:${c.text};--fg-subtle:${c.muted};--fg-muted:${c.muted}}
html.dark:root{--fg-interactive:${c.highlight};--fg-interactive-hover:#fff}
/* Marca d'água: fica no fundo da área de conteúdo; os cartões e tabelas são opacos e passam por cima */
main{position:relative;isolation:isolate}
main::before{content:"";position:sticky;top:0;z-index:-1;flex:none;width:100%;height:calc(100vh - 60px);margin-bottom:calc(60px - 100vh);background:${logo} center 58%/min(74%,860px) auto no-repeat;opacity:.045;pointer-events:none}
html.dark main::before{filter:invert(1);opacity:.05}
/* No menu lateral, a marca sobe na vertical pelo espaço vazio (só onde a tela é alta o bastante) */
@media(min-height:860px){aside{position:relative;isolation:isolate}
aside::after{content:"";position:absolute;z-index:-1;left:50%;bottom:calc(100px + 115px);width:210px;aspect-ratio:300/80;background:${logo} center/contain no-repeat;transform:translate(-50%,50%) rotate(-90deg);opacity:.09;pointer-events:none}}
html.dark aside::after{filter:invert(1)}
/* Entrada: o logotipo no lugar do símbolo do Medusa */
.min-h-dvh.w-dvw{position:relative;isolation:isolate}
.min-h-dvh.w-dvw::before{content:"";position:absolute;inset:0;z-index:-1;background:${logo} center/115% auto no-repeat;opacity:.045}
.min-h-dvh.w-dvw div:has(>div>svg[viewBox="0 0 400 400"]){width:180px;height:48px;background:${logo} center/contain no-repeat;box-shadow:none}
.min-h-dvh.w-dvw div:has(>div>svg[viewBox="0 0 400 400"])::after,.min-h-dvh.w-dvw div:has(>svg[viewBox="0 0 400 400"]){display:none!important}
html.dark .min-h-dvh.w-dvw div:has(>div>svg[viewBox="0 0 400 400"]){filter:brightness(4)}
${texture ? `
/* Textura, degradê e vidro */
html:root:not(.dark) main{background:radial-gradient(60vw 50vh at 100% 0,${c.highlight},transparent 70%),radial-gradient(50vw 60vh at 0 100%,${c.highlight}b3,transparent 70%),${c.background}}
html:root:not(.dark) aside{background:linear-gradient(170deg,${c.background},${c.hover} 45%,${c.highlight})}
html:root:not(.dark) main .shadow-elevation-card-rest{background:linear-gradient(170deg,#fff,#fffffff0);border-radius:18px;box-shadow:0 0 0 1px ${c.primary}1f,0 18px 36px -24px ${c.primary_dark}80}
.bg-ui-button-inverted{background-image:linear-gradient(135deg,#ffffff2e,transparent 55%,#0000001f)}
.min-h-dvh.w-dvw{background:${texture} center/cover no-repeat}
.min-h-dvh.w-dvw::before{background:${logo} center/115% auto no-repeat;filter:brightness(0) invert(1);opacity:.14}
.min-h-dvh.w-dvw>div{box-sizing:content-box;padding:40px 36px 28px;border-radius:32px;background:linear-gradient(150deg,#ffffffe6,#ffffffb8);backdrop-filter:blur(26px) saturate(1.5);box-shadow:inset 0 1px 0 #fff,0 40px 80px -30px ${c.text}b3}
html.dark .min-h-dvh.w-dvw>div{background:linear-gradient(150deg,#2a1118e0,#2a1118b8);box-shadow:inset 0 1px 0 #ffffff40,0 40px 80px -30px #000}
@media(max-width:480px){.min-h-dvh.w-dvw>div{padding:36px 22px 24px}}` : ""}
`
}

/** Plugin do Vite do painel. Vale em desenvolvimento e no build. */
export function adminBrand(client = process.env.STORE_CLIENT) {
  const found = readBrand(client)
  if (!found) return []
  const { brand, dir } = found
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c")
  const script = `window.__ADMIN_BRAND__=${json({ name: brand.name })};
${brand.language ? `try{if(!/(^|; )lng=/.test(document.cookie)&&!localStorage.getItem("lng"))localStorage.setItem("lng",${json(brand.language)})}catch{}` : ""}
new MutationObserver(function(){var t=document.title,n=t.replace(/Medusa$/,${json(brand.name)});if(t!==n)document.title=n}).observe(document.head,{childList:true,subtree:true,characterData:true})`
  return [
    {
      name: "orvion-admin-brand",
      transformIndexHtml: () => [
        { tag: "script", children: script, injectTo: "head-prepend" as const },
        { tag: "link", attrs: { rel: "icon", type: "image/svg+xml", href: `data:image/svg+xml;base64,${readFileSync(join(dir, brand.symbol)).toString("base64")}` }, injectTo: "head" as const },
        // No body, depois do CSS do painel, para as variáveis da marca valerem
        { tag: "style", children: brandCss(found), injectTo: "body" as const },
      ],
    },
  ]
}
