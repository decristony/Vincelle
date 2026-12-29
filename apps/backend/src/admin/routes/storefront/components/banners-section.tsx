import { ArrowDownMini, ArrowUpMini, ExclamationCircle, Photo, Trash } from "@medusajs/icons"
import { Badge, Button, Heading, IconButton, Input, Label, Switch, Text, toast } from "@medusajs/ui"
import { useRef, useState } from "react"
import { api, newId, type Banner, type BannerImage, type Manifest } from "../../../lib/storefront-api"
import { t } from "../../../lib/i18n"

type Slot = Manifest["banners"][number]
type Props = {
  manifest: Manifest
  banners: Banner[]
  errors: Record<string, string>
  onChange: (banners: Banner[]) => void
}

async function upload(file: File): Promise<BannerImage> {
  const form = new FormData()
  form.append("file", file)
  const r = await api<{ image: BannerImage }>("/admin/storefront/banner-image", { method: "POST", body: form })
  return r.image
}

/** Avisos de tamanho: imagem menor que o recomendado fica borrada; proporção diferente é cortada. */
function sizeWarning(img: BannerImage, w: number, h: number) {
  if (!img.width || !img.height) return null
  if (img.width < w * 0.75 || img.height < h * 0.75) return t("Imagem pequena ({0}×{1}); recomendado {2}×{3}. Pode ficar borrada.", img.width, img.height, w, h)
  const diff = Math.abs(img.width / img.height - w / h) / (w / h)
  if (diff > 0.15) return t("Proporção diferente da recomendada ({0}×{1}): as bordas serão cortadas. Clique na imagem para marcar o ponto que não pode ser cortado.", w, h)
  return null
}

const toLocal = (iso?: string | null) => {
  if (!iso) return ""
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null)

function ImagePicker({ label, onPicked }: { label: string; onPicked: (img: BannerImage) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ""
          if (!f) return
          setBusy(true)
          try {
            onPicked(await upload(f))
          } catch (err) {
            toast.error((err as Error).message)
          } finally {
            setBusy(false)
          }
        }}
      />
      <Button size="small" variant="secondary" type="button" isLoading={busy} onClick={() => ref.current?.click()}>
        <Photo /> {label}
      </Button>
    </>
  )
}

function BannerCard({ b, slot, index, count, errors, prefix, update, move, remove }: {
  b: Banner
  slot: Slot
  index: number
  count: number
  errors: Record<string, string>
  prefix: string
  update: (patch: Partial<Banner>) => void
  move: (dir: -1 | 1) => void
  remove: () => void
}) {
  const warn = sizeWarning(b.image, slot.width, slot.height)
  const err = (f: string) => errors[`${prefix}.${f}`]
  const now = new Date().toISOString()
  const status = !b.active
    ? { label: t("Pausado"), color: "grey" as const }
    : b.starts_at && b.starts_at > now
    ? { label: t("Agendado"), color: "blue" as const }
    : b.ends_at && b.ends_at <= now
    ? { label: t("Encerrado"), color: "grey" as const }
    : { label: t("No ar após publicar"), color: "green" as const }
  return (
    <div className="flex flex-col gap-4 rounded-lg border p-4 lg:flex-row">
      <div className="flex w-full shrink-0 flex-col gap-y-2 lg:w-80">
        <button
          type="button"
          className="relative block overflow-hidden rounded-md border"
          style={{ aspectRatio: `${slot.width} / ${slot.height}` }}
          title={t("Clique para marcar o ponto principal da imagem (não será cortado)")}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            update({ focal: { x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) } })
          }}
        >
          <img
            src={b.image.url}
            alt=""
            className="h-full w-full object-cover"
            style={{ objectPosition: `${b.focal?.x ?? 50}% ${b.focal?.y ?? 50}%` }}
          />
          {b.focal && (
            <span
              className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
              style={{ left: `${b.focal.x}%`, top: `${b.focal.y}%`, background: "rgba(0,0,0,.4)" }}
              aria-hidden="true"
            />
          )}
        </button>
        {warn && (
          <Text size="xsmall" className="text-ui-fg-subtle flex gap-x-1">
            <ExclamationCircle className="text-ui-tag-orange-icon shrink-0" /> {warn}
          </Text>
        )}
        <div className="flex flex-wrap gap-2">
          <ImagePicker label={t("Trocar imagem")} onPicked={(image) => update({ image, focal: null })} />
          {slot.mobile && (
            <ImagePicker label={b.mobile_image ? t("Trocar versão celular") : t("Versão para celular")} onPicked={(mobile_image) => update({ mobile_image })} />
          )}
          {b.mobile_image && (
            <Button size="small" variant="transparent" type="button" onClick={() => update({ mobile_image: null })}>
              {t("Remover versão celular")}
            </Button>
          )}
        </div>
        {slot.mobile && (
          <Text size="xsmall" className="text-ui-fg-muted">
            {t("Celular:")}{" "}{slot.mobile.width}×{slot.mobile.height}. {b.mobile_image ? t("Versão própria enviada.") : t("Sem versão própria: usa a imagem principal.")}
          </Text>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-x-2">
            <Badge size="2xsmall" color={status.color}>{status.label}</Badge>
            <Text size="xsmall" className="text-ui-fg-muted">{t("Posição")}{" "}{index + 1}{" "}{t("de")}{" "}{count}</Text>
          </div>
          <div className="flex items-center gap-x-1">
            <IconButton size="small" variant="transparent" disabled={index === 0} onClick={() => move(-1)} aria-label={t("Mover para cima")}><ArrowUpMini /></IconButton>
            <IconButton size="small" variant="transparent" disabled={index === count - 1} onClick={() => move(1)} aria-label={t("Mover para baixo")}><ArrowDownMini /></IconButton>
            <IconButton size="small" variant="transparent" onClick={remove} aria-label={t("Remover banner")}><Trash /></IconButton>
          </div>
        </div>
        <div className="flex flex-col gap-y-1">
          <Label size="small" weight="plus" htmlFor={`${b.id}-alt`}>{t("Descrição da imagem *")}</Label>
          <Input id={`${b.id}-alt`} value={b.alt} maxLength={200} placeholder={t("Ex.: Modelo usando vestido floral da coleção de verão")} aria-invalid={!!err("alt")} onChange={(e) => update({ alt: e.target.value })} />
          <Text size="xsmall" className={err("alt") ? "text-ui-fg-error" : "text-ui-fg-subtle"}>
            {err("alt") ?? t("Para quem usa leitor de tela e para o Google.")}
          </Text>
        </div>
        {slot.fields.includes("title") && (
          <div className="flex flex-col gap-y-1">
            <Label size="small" htmlFor={`${b.id}-title`}>{t("Título sobre a imagem")}</Label>
            <Input id={`${b.id}-title`} value={b.title ?? ""} maxLength={120} onChange={(e) => update({ title: e.target.value })} />
          </div>
        )}
        {slot.fields.includes("subtitle") && (
          <div className="flex flex-col gap-y-1">
            <Label size="small" htmlFor={`${b.id}-sub`}>{t("Texto de apoio")}</Label>
            <Input id={`${b.id}-sub`} value={b.subtitle ?? ""} maxLength={240} onChange={(e) => update({ subtitle: e.target.value })} />
          </div>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-y-1">
            <Label size="small" htmlFor={`${b.id}-link`}>{t("Ao clicar, abrir")}</Label>
            <Input id={`${b.id}-link`} value={b.link ?? ""} placeholder={t("/categoria/vestidos ou https://...")} aria-invalid={!!err("link")} onChange={(e) => update({ link: e.target.value })} />
            {err("link") && <Text size="xsmall" className="text-ui-fg-error" role="alert">{err("link")}</Text>}
          </div>
          {slot.fields.includes("button") && (
            <div className="flex flex-col gap-y-1">
              <Label size="small" htmlFor={`${b.id}-btn`}>{t("Texto do botão")}</Label>
              <Input id={`${b.id}-btn`} value={b.button_label ?? ""} maxLength={40} placeholder={t("Ex.: Ver coleção")} onChange={(e) => update({ button_label: e.target.value })} />
            </div>
          )}
          <div className="flex flex-col gap-y-1">
            <Label size="small" htmlFor={`${b.id}-start`}>{t("Entrar no ar em (opcional)")}</Label>
            <Input id={`${b.id}-start`} type="datetime-local" value={toLocal(b.starts_at)} onChange={(e) => update({ starts_at: fromLocal(e.target.value) })} />
          </div>
          <div className="flex flex-col gap-y-1">
            <Label size="small" htmlFor={`${b.id}-end`}>{t("Sair do ar em (opcional)")}</Label>
            <Input id={`${b.id}-end`} type="datetime-local" value={toLocal(b.ends_at)} aria-invalid={!!err("ends_at")} onChange={(e) => update({ ends_at: fromLocal(e.target.value) })} />
            {err("ends_at") && <Text size="xsmall" className="text-ui-fg-error" role="alert">{err("ends_at")}</Text>}
          </div>
        </div>
        <div className="flex items-center gap-x-2">
          <Switch id={`${b.id}-active`} checked={b.active} onCheckedChange={(active) => update({ active })} />
          <Label size="small" htmlFor={`${b.id}-active`}>{t("Ativo")}</Label>
        </div>
      </div>
    </div>
  )
}

/** Banners por posição do tema: enviar, ordenar, agendar, pausar e remover. */
export function BannersSection({ manifest, banners, errors, onChange }: Props) {
  return (
    <section className="flex flex-col gap-y-6" aria-labelledby="sf-banners">
      <div>
        <Heading level="h2" id="sf-banners">Banners</Heading>
        <Text size="small" className="text-ui-fg-subtle">{t("Imagens em JPG, PNG, WebP ou AVIF. Use fotos na medida recomendada para ficarem nítidas.")}</Text>
        {errors["banners"] && <Text size="small" className="text-ui-fg-error" role="alert">{errors["banners"]}</Text>}
      </div>
      {manifest.banners.map((slot) => {
        const list = banners.filter((b) => b.slot === slot.slot)
        const replaceSlot = (next: Banner[]) => onChange([...banners.filter((b) => b.slot !== slot.slot), ...next])
        return (
          <div key={slot.slot} className="flex flex-col gap-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <Text size="small" weight="plus">{slot.label}</Text>
                <Text size="xsmall" className="text-ui-fg-subtle">
                  {slot.help ? `${slot.help} ` : ""}{t("Medida recomendada:")}{" "}{slot.width}×{slot.height}{" "}{t("px. Até")}{" "}{slot.max}.
                </Text>
              </div>
              {list.length < slot.max && (
                <ImagePicker
                  label={t("Adicionar banner")}
                  onPicked={(image) => replaceSlot([...list, { id: newId(), slot: slot.slot, image, alt: "", active: true }])}
                />
              )}
            </div>
            {list.length === 0 && (
              <div className="text-ui-fg-subtle txt-small rounded-lg border border-dashed p-6 text-center">
                {t("Nenhum banner nesta posição. A loja mostra o visual padrão do tema.")}
              </div>
            )}
            {list.map((b, i) => {
              return (
                <BannerCard
                  key={b.id}
                  b={b}
                  slot={slot}
                  index={i}
                  count={list.length}
                  errors={errors}
                  prefix={`banner:${b.id}`}
                  update={(patch) => replaceSlot(list.map((x) => (x.id === b.id ? { ...x, ...patch } : x)))}
                  move={(dir) => {
                    const next = [...list]
                    ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
                    replaceSlot(next)
                  }}
                  remove={() => replaceSlot(list.filter((x) => x.id !== b.id))}
                />
              )
            })}
          </div>
        )
      })}
    </section>
  )
}
