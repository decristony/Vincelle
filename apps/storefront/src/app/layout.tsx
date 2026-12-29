import type { Metadata, Viewport } from "next"
import type { CSSProperties, ReactNode } from "react"
import { AppDock, AppHeader } from "@/components/app/app-nav"
import { BagDrawer } from "@/components/boutique/bag"
import { BoutiqueDock, BoutiqueHeader } from "@/components/boutique/nav"
import { LapelDock } from "@/components/editorial/dock"
import { MotionScript } from "@/components/editorial/opening"
import { Motion } from "@/components/editorial/motion"
import { EditorialHeader } from "@/components/editorial/header"
import { Announcement } from "@/components/layout/announcement"
import { Footer } from "@/components/layout/footer"
import { Header, navItems } from "@/components/layout/header"
import { getAppearance, text } from "@/lib/appearance"
import { cartLines } from "@/lib/cart-lines"
import { BASE_URL } from "@/lib/config"
import { cartCount, retrieveCart } from "@/lib/medusa/cart"
import { getTheme } from "@/themes"
import "./globals.css"

export async function generateMetadata(): Promise<Metadata> {
  const a = await getAppearance()
  return {
    metadataBase: new URL(BASE_URL),
    title: { default: a.store_name, template: `%s | ${a.store_name}` },
    openGraph: { siteName: a.store_name, locale: "pt_BR", type: "website" },
    ...(getTheme(a.theme).appIcon ? { manifest: "/api/manifesto", appleWebApp: { title: a.store_name, statusBarStyle: "default" as const } } : {}),
    // STORE_NOINDEX=1: loja de demonstração fica fora do Google
    robots: a.preview || process.env.STORE_NOINDEX === "1" ? { index: false, follow: false } : undefined,
  }
}

export async function generateViewport(): Promise<Viewport> {
  const a = await getAppearance()
  return { themeColor: a.colors.header_bg ?? a.colors.primary }
}

/** Cores do painel viram variáveis CSS (--sf-primary e a cor de texto legível sobre ela, --sf-on-primary). */
function colorVars(colors: Record<string, string>, on: Record<string, string>) {
  const style: Record<string, string> = {}
  for (const [k, v] of Object.entries(colors)) {
    if (/^[a-z][a-z0-9_-]*$/.test(k) && /^#[0-9a-f]{6}$/i.test(v)) style[`--sf-${k}`] = v
  }
  for (const [k, v] of Object.entries(on)) {
    if (/^[a-z][a-z0-9_-]*$/.test(k) && /^#[0-9a-f]{6}$/i.test(v)) style[`--sf-on-${k}`] = v
  }
  return style as CSSProperties
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const appearance = await getAppearance()
  const theme = getTheme(appearance.theme)
  const { Logo, Mark } = theme
  const boutique = theme.boutique ? await Promise.all([navItems(), retrieveCart()]) : null
  const lines = boutique ? cartLines(boutique[1]) : []
  const pieces = lines.reduce((s, l) => s + l.quantity, 0)
  const app = !boutique && theme.shell === "app" ? await Promise.all([navItems(), cartCount().catch(() => 0)]) : null
  return (
    <html lang="pt-BR" suppressHydrationWarning={theme.editorial} data-theme={theme.key} className={theme.fontClass} style={colorVars(appearance.colors, appearance.on_colors)}>
      <body>
        {theme.editorial && <MotionScript />}
        <a href="#conteudo" className="sf-skip">Ir para o conteúdo</a>
        {appearance.preview && (
          <div className="bg-[#ffd84d] px-4 py-2 text-center text-sm text-black" role="status">
            Prévia do rascunho: só você está vendo.{" "}
            {/* Rota de API (não é página): navegação completa de propósito */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/api/preview/sair" className="underline">Sair da prévia</a>
          </div>
        )}
        <Announcement text={text(appearance, "announcement")} />
        {boutique && theme.editorial ? <EditorialHeader storeName={appearance.store_name} logo={Logo ? <Logo /> : appearance.store_name} items={boutique[0]} count={pieces} />
          : boutique ? <BoutiqueHeader storeName={appearance.store_name} logo={Logo ? <Logo /> : appearance.store_name} items={boutique[0]} count={pieces} />
          : app ? <AppHeader storeName={appearance.store_name} items={app[0]} count={app[1]} /> : <Header theme={theme} storeName={appearance.store_name} />}
        <main id="conteudo" className="flex-1">{children}</main>

        <Footer appearance={appearance} storeName={appearance.store_name} logo={Logo && <Logo />} sign={theme.boutique && !theme.editorial && Logo ? <Logo className="bt-sign" /> : null} />
        {app && <AppDock count={app[1]} />}
        {boutique && (
          <>
            {theme.editorial ? <><LapelDock count={pieces} /><Motion /></> : <BoutiqueDock count={pieces} />}
            <BagDrawer lines={lines} total={Number(boutique[1]?.item_total ?? 0)} currency={boutique[1]?.currency_code ?? "brl"} mark={Mark && <Mark className="bt-mark" facetas />} />
          </>
        )}
      </body>
    </html>
  )
}
