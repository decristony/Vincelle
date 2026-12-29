import { getAppearance } from "@/lib/appearance"
import { getTheme } from "@/themes"

/** Manifesto: a loja pode ser instalada na tela inicial e abre sem a barra do navegador. */
export async function GET() {
  const a = await getAppearance()
  if (!getTheme(a.theme).appIcon) return new Response(null, { status: 404 })
  const color = a.colors.header_bg ?? "#fdf6f7"
  return Response.json(
    {
      name: a.store_name, short_name: a.store_name, lang: "pt-BR", start_url: "/", scope: "/", display: "standalone",
      background_color: color, theme_color: color,
      icons: [192, 512].map((s) => ({ src: `/api/icone/${s}`, sizes: `${s}x${s}`, type: "image/png", purpose: "any maskable" })),
    },
    { headers: { "content-type": "application/manifest+json" } }
  )
}
