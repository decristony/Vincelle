import { Heading, Input, Label, Text } from "@medusajs/ui"
import { paragraphDoc, type Manifest, type RichNode } from "../../../lib/storefront-api"
import { RichEditor } from "./rich-editor"
import { t } from "../../../lib/i18n"

type Props = {
  manifest: Manifest
  texts: Record<string, string | RichNode>
  errors: Record<string, string>
  onChange: (texts: Record<string, string | RichNode>) => void
}

/** Textos curtos e formatados, agrupados (topo, página inicial, rodapé, contato...). */
export function TextsSection({ manifest, texts, errors, onChange }: Props) {
  const groups = [...new Set(manifest.texts.map((txt) => txt.group))]
  return (
    <section className="flex flex-col gap-y-6" aria-labelledby="sf-texts">
      <div>
        <Heading level="h2" id="sf-texts">{t("Textos")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">{t("Avisos, apresentação, contato e rodapé.")}</Text>
      </div>
      {groups.map((g) => (
        <fieldset key={g} className="flex flex-col gap-y-4 rounded-lg border p-4">
          <legend className="txt-compact-small-plus px-1">{g}</legend>
          {manifest.texts
            .filter((txt) => txt.group === g)
            .map((txt) => {
              const id = `text-${txt.key}`
              const err = errors[`texts.${txt.key}`]
              if (txt.type === "line") {
                const v = (texts[txt.key] as string | undefined) ?? txt.default
                return (
                  <div key={txt.key} className="flex flex-col gap-y-1">
                    <div className="flex justify-between">
                      <Label htmlFor={id} size="small" weight="plus">{txt.label}</Label>
                      {txt.max && <Text size="xsmall" className="text-ui-fg-muted">{v.length}/{txt.max}</Text>}
                    </div>
                    <Input id={id} value={v} maxLength={txt.max} aria-invalid={!!err} onChange={(e) => onChange({ ...texts, [txt.key]: e.target.value })} />
                    {txt.help && <Text size="xsmall" className="text-ui-fg-subtle">{txt.help}</Text>}
                    {err && <Text size="xsmall" className="text-ui-fg-error" role="alert">{err}</Text>}
                  </div>
                )
              }
              const v = (texts[txt.key] as RichNode | undefined) ?? paragraphDoc(txt.default)
              return (
                <div key={txt.key} className="flex flex-col gap-y-1">
                  <Label size="small" weight="plus">{txt.label}</Label>
                  <RichEditor label={txt.label} value={v} onChange={(doc) => onChange({ ...texts, [txt.key]: doc })} />
                  {txt.help && <Text size="xsmall" className="text-ui-fg-subtle">{txt.help}</Text>}
                  {err && <Text size="xsmall" className="text-ui-fg-error" role="alert">{err}</Text>}
                </div>
              )
            })}
        </fieldset>
      ))}
    </section>
  )
}
