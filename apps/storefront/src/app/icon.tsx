import { ImageResponse } from "next/og"
import { getAppearance } from "@/lib/appearance"
import { DropIcon, LapelIcon, StitchIcon } from "@/lib/app-icon"
import { getTheme } from "@/themes"

export const size = { width: 64, height: 64 }
export const contentType = "image/png"

/** Ícone da aba gerado da identidade da loja: inicial do nome na cor principal. */
export default async function Icon() {
  const a = await getAppearance()
  const appIcon = getTheme(a.theme).appIcon
  if (appIcon === "lapel") return new ImageResponse(<LapelIcon side={64} letter="#f7f5f1" accent="#c9785c" background={a.colors.primary ?? "#161513"} />, size)
  if (appIcon === "stitch") return new ImageResponse(<StitchIcon side={64} letter="#f7f5f1" thread="#c9785c" background={a.colors.primary ?? "#161513"} />, size)
  if (appIcon === "drop") return new ImageResponse(<DropIcon side={64} color={a.colors.accent ?? "#e85275"} background="transparent" />, size)
  const letter = (a.store_name?.trim()[0] ?? "L").toUpperCase()
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: a.colors.primary ?? "#111111", color: a.on_colors.primary ?? "#ffffff", fontSize: 40, fontWeight: 700, borderRadius: 12 }}>
        {letter}
      </div>
    ),
    size
  )
}
