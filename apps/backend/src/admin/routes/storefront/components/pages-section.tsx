import { Badge, Heading, Input, Label, Text } from "@medusajs/ui"
import { useState } from "react"
import { paragraphDoc, type Appearance, type Manifest } from "../../../lib/storefront-api"
import { RichEditor } from "./rich-editor"
import { t } from "../../../lib/i18n"

type Props = {
  manifest: Manifest
  pages: NonNullable<Appearance["pages"]>
  errors: Record<string, string>
  onChange: (pages: NonNullable<Appearance["pages"]>) => void
}

/** Páginas institucionais (sobre, contato, políticas). As jurídicas avisam enquanto forem só modelo. */
export function PagesSection({ manifest, pages, errors, onChange }: Props) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <section className="flex flex-col gap-y-4" aria-labelledby="sf-pages">
      <div>
        <Heading level="h2" id="sf-pages">{t("Páginas")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">{t("Textos das páginas institucionais da loja.")}</Text>
      </div>
      <div className="divide-y rounded-lg border">
        {manifest.pages.map((p) => {
          const cur = pages[p.handle] ?? {}
          const isTemplate = p.legal && !cur.body
          const expanded = open === p.handle
          return (
            <div key={p.handle}>
              <button
                type="button"
                className="hover:bg-ui-bg-base-hover flex w-full items-center justify-between gap-4 px-4 py-3 text-left"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : p.handle)}
              >
                <span className="flex items-center gap-x-2">
                  <Text size="small" weight="plus">{cur.title ?? p.title}</Text>
                  {isTemplate && <Badge size="2xsmall" color="orange">{t("Modelo — revisar com o jurídico")}</Badge>}
                </span>
                <Text size="xsmall" className="text-ui-fg-muted">/{p.handle}</Text>
              </button>
              {expanded && (
                <div className="flex flex-col gap-y-3 px-4 pb-4">
                  <div className="flex flex-col gap-y-1">
                    <Label htmlFor={`page-${p.handle}`} size="small" weight="plus">{t("Título")}</Label>
                    <Input
                      id={`page-${p.handle}`}
                      value={cur.title ?? p.title}
                      onChange={(e) => onChange({ ...pages, [p.handle]: { ...cur, title: e.target.value } })}
                    />
                    {errors[`pages.${p.handle}.title`] && (
                      <Text size="xsmall" className="text-ui-fg-error" role="alert">{errors[`pages.${p.handle}.title`]}</Text>
                    )}
                  </div>
                  <RichEditor
                    label={t("Texto da página {0}", p.label)}
                    value={cur.body ?? paragraphDoc(p.default)}
                    onChange={(body) => onChange({ ...pages, [p.handle]: { ...cur, body } })}
                  />
                  {errors[`pages.${p.handle}.body`] && (
                    <Text size="xsmall" className="text-ui-fg-error" role="alert">{errors[`pages.${p.handle}.body`]}</Text>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
