import { ImageResponse } from "next/og"
import { getAppearance } from "@/lib/appearance"
import { DropIcon, LapelIcon, StitchIcon } from "@/lib/app-icon"
import { getTheme } from "@/themes"

/** Ícone para a tela inicial do celular (manifesto). */
export async function GET(_: Request, { params }: { params: Promise<{ lado: string }> }) {
  const side = Number((await params).lado)
  const a = await getAppearance()
  const appIcon = getTheme(a.theme).appIcon
  if (![180, 192, 512].includes(side) || !appIcon) return new Response(null, { status: 404 })
  if (appIcon === "lapel") return new ImageResponse(<LapelIcon side={side} letter="#f7f5f1" accent="#c9785c" background={a.colors.primary ?? "#161513"} />, { width: side, height: side, headers: { "cache-control": "public, max-age=86400" } })
  if (appIcon === "stitch") return new ImageResponse(<StitchIcon side={side} letter="#f7f5f1" thread="#c9785c" background={a.colors.primary ?? "#161513"} />, { width: side, height: side, headers: { "cache-control": "public, max-age=86400" } })
  return new ImageResponse(<DropIcon side={side} color={a.colors.accent ?? "#e85275"} background={a.colors.petal ?? "#f8d0d7"} />, { width: side, height: side, headers: { "cache-control": "public, max-age=86400" } })
}
