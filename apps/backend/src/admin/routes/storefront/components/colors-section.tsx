import { ArrowUturnLeft } from "@medusajs/icons"
import { Button, Heading, Input, Label, Text } from "@medusajs/ui"
import { contrast, normalizeHex, onColor } from "../../../../modules/storefront-settings/core/color"
import type { Manifest } from "../../../lib/storefront-api"
import { t } from "../../../lib/i18n"

type Props = {
  manifest: Manifest
  colors: Record<string, string>
  errors: Record<string, string>
  onChange: (colors: Record<string, string>) => void
}

/** Cores principais: seletor + código, aviso de contraste na hora e amostra de como fica. */
export function ColorsSection({ manifest, colors, errors, onChange }: Props) {
  const eff = (k: string) => normalizeHex(colors[k]) ?? manifest.colors.find((c) => c.key === k)!.default
  return (
    <section className="flex flex-col gap-y-4" aria-labelledby="sf-colors">
      <div>
        <Heading level="h2" id="sf-colors">{t("Cores")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {t("As cores principais da loja. O restante do visual é definido pelo tema.")}
        </Text>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {manifest.colors.map((c) => {
          const value = eff(c.key)
          const changed = !!colors[c.key] && colors[c.key] !== c.default
          const ref = c.against ? normalizeHex(c.against) ?? eff(c.against) : null
          const ratio = ref ? contrast(value, ref) : null
          const low = ratio !== null && ratio < c.min_contrast
          const id = `color-${c.key}`
          return (
            <div key={c.key} className="flex flex-col gap-y-2 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <Label htmlFor={id} weight="plus">{c.label}</Label>
                {changed && (
                  <Button size="small" variant="transparent" onClick={() => {
                    const next = { ...colors }
                    delete next[c.key]
                    onChange(next)
                  }}>
                    <ArrowUturnLeft />{" "}{t("Padrão do tema")}
                  </Button>
                )}
              </div>
              {c.help && <Text size="xsmall" className="text-ui-fg-subtle">{c.help}</Text>}
              <div className="flex items-center gap-x-2">
                <input
                  type="color"
                  aria-label={t("Escolher {0}", c.label)}
                  className="h-9 w-12 cursor-pointer rounded border bg-transparent p-0.5"
                  value={value}
                  onChange={(e) => onChange({ ...colors, [c.key]: e.target.value })}
                />
                <Input
                  id={id}
                  size="small"
                  className="w-28 font-mono"
                  value={colors[c.key] ?? value}
                  maxLength={7}
                  aria-invalid={low || !!errors[`colors.${c.key}`]}
                  onChange={(e) => onChange({ ...colors, [c.key]: e.target.value })}
                />
                <span
                  className="txt-compact-small-plus rounded-md px-3 py-1.5"
                  style={{ background: value, color: onColor(value) }}
                  aria-hidden="true"
                >
                  {t("Exemplo")}
                </span>
              </div>
              {(low || errors[`colors.${c.key}`]) && (
                <Text size="xsmall" className="text-ui-fg-error" role="alert">
                  {errors[`colors.${c.key}`] ??
                    t("Pouco contraste ({0}:1). Escolha um tom mais {1}.", ratio!.toFixed(1).replace(".", ","), ref && contrast(ref, "#ffffff") > 4.5 ? t("claro") : t("escuro"))}
                </Text>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
