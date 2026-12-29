import { defineRouteConfig } from "@medusajs/admin-sdk"
import { CurrencyDollar } from "@medusajs/icons"
import { Badge, Button, Checkbox, Container, Heading, Input, Label, Select, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { t } from "../../lib/i18n"
import { url } from "../../lib/import-api"
import { adjustPrice, parsePrice, showPrice, type Rounding } from "../../lib/prices"

type Price = { id: string; amount: number; currency_code: string; min_quantity: number | null; max_quantity: number | null; rules?: Record<string, string> }
type Variant = { id: string; title: string; sku: string | null; prices: Price[] }
type Product = { id: string; title: string; thumbnail: string | null; status: string; variants: Variant[] }

const PAGE = 50
const CURRENCY = "brl"
/** Preço comum da variação: sem regra de região nem de quantidade. */
const base = (v: Variant) => v.prices.find((p) => p.currency_code === CURRENCY && !Object.keys(p.rules ?? {}).length && !p.min_quantity && !p.max_quantity)

async function call<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(url(path), { credentials: "include", method: body ? "POST" : "GET", ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.message || String(r.status))
  return j
}

/** Todos os preços numa tela: digita na linha ou ajusta vários por percentual, confere e salva de uma vez. */
const PricesPage = () => {
  const [q, setQ] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const [data, setData] = useState<{ products: Product[]; count: number } | null>(null)
  const [failed, setFailed] = useState(false)
  /** Preços digitados, por variação */
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [percent, setPercent] = useState("-10")
  const [rounding, setRounding] = useState<Rounding>("none")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => { setSearch(q.trim()); setPage(0) }, 300)
    return () => clearTimeout(id)
  }, [q])

  const load = useCallback(async () => {
    setFailed(false)
    const p = new URLSearchParams({ limit: String(PAGE), offset: String(page * PAGE), order: "title", fields: "id,title,thumbnail,status,*variants,*variants.prices" })
    if (search) p.set("q", search)
    try {
      setData(await call(`/admin/products?${p}`))
    } catch {
      setFailed(true)
    }
  }, [page, search])
  useEffect(() => { void load() }, [load])

  const products = useMemo(() => data?.products ?? [], [data])
  const changes = useMemo(() => {
    const list: { product: Product; variant: Variant; from: number | null; to: number | null }[] = []
    for (const product of products) for (const variant of product.variants) {
      const text = edits[variant.id]
      if (text === undefined) continue
      const from = base(variant)?.amount ?? null, to = parsePrice(text)
      if (to !== from) list.push({ product, variant, from, to })
    }
    return list
  }, [products, edits])
  const invalid = changes.some((c) => c.to === null)
  const dirty = changes.length > 0

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const current = (v: Variant) => edits[v.id] ?? (base(v) ? showPrice(base(v)!.amount) : "")
  const write = (vs: Variant[], text: string) => setEdits((e) => ({ ...e, ...Object.fromEntries(vs.map((v) => [v.id, text])) }))
  const flip = (set: Set<string>, id: string) => { const n = new Set(set); if (!n.delete(id)) n.add(id); return n }

  const applyPercent = () => {
    const pct = Number(percent.replace(",", "."))
    if (!percent.trim() || !Number.isFinite(pct) || pct <= -100 || pct > 1000) return toast.error(t("Use um percentual entre -99 e 1000."))
    const next: Record<string, string> = {}
    for (const p of products) if (picked.has(p.id)) for (const v of p.variants) {
      const now = parsePrice(current(v))
      if (now !== null) next[v.id] = showPrice(adjustPrice(now, pct, rounding))
    }
    setEdits((e) => ({ ...e, ...next }))
  }

  const save = async () => {
    setSaving(true)
    const byProduct = new Map<string, typeof changes>()
    for (const c of changes) byProduct.set(c.product.id, [...(byProduct.get(c.product.id) ?? []), c])
    const done: string[] = []
    let error = ""
    for (const [id, list] of byProduct) {
      try {
        // Reenvia os outros preços da variação como estão: o que falta na lista seria apagado
        await call(`/admin/products/${id}/variants/batch`, {
          update: list.map(({ variant, to }) => {
            const mine = base(variant)
            const others = variant.prices.filter((p) => p !== mine).map((p) => ({
              id: p.id, amount: p.amount, currency_code: p.currency_code,
              ...(p.min_quantity ? { min_quantity: p.min_quantity } : {}), ...(p.max_quantity ? { max_quantity: p.max_quantity } : {}),
              ...(Object.keys(p.rules ?? {}).length ? { rules: p.rules } : {}),
            }))
            return { id: variant.id, prices: [...others, { ...(mine ? { id: mine.id } : {}), currency_code: CURRENCY, amount: to }] }
          }),
        })
        done.push(...list.map((c) => c.variant.id))
      } catch (e) {
        error ||= `${list[0].product.title}: ${(e as Error).message}`
      }
    }
    setEdits((e) => Object.fromEntries(Object.entries(e).filter(([id]) => !done.includes(id))))
    await load()
    setSaving(false)
    if (done.length) toast.success(done.length === 1 ? t("1 preço salvo") : t("{0} preços salvos", done.length))
    if (error) toast.error(t("Alguns preços não foram salvos"), { description: error })
  }

  const field = (vs: Variant[], label: string) => {
    const text = current(vs[0]), before = base(vs[0])?.amount ?? null, now = parsePrice(text)
    const changed = edits[vs[0].id] !== undefined && now !== before
    return (
      <div className="flex flex-col items-end gap-y-1">
        <div className="flex items-center gap-x-2">
          {changed && before !== null && <Text size="small" className="text-ui-fg-subtle line-through">{showPrice(before)}</Text>}
          <span className="text-ui-fg-subtle txt-small">R$</span>
          <Input size="small" className={`w-28 text-right ${changed ? "bg-ui-bg-highlight" : ""}`} inputMode="decimal" aria-label={label} aria-invalid={changed && now === null} value={text} onChange={(e) => write(vs, e.target.value)} />
        </div>
        {changed && now === null && <Text size="xsmall" className="text-ui-fg-error">{t("Digite um preço, como 219,90")}</Text>}
      </div>
    )
  }

  const all = products.length > 0 && products.every((p) => picked.has(p.id))
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE))

  return (
    <div className="flex flex-col gap-y-3 pb-20">
      <Container className="flex flex-col gap-y-4 px-6 py-4">
        <div>
          <Heading level="h1">{t("Preços rápidos")}</Heading>
          <Text size="small" className="text-ui-fg-subtle">{t("Mude um preço direto na linha ou marque vários e ajuste por percentual. Nada vai para a loja antes de salvar.")}</Text>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Input type="search" className="w-64" placeholder={t("Buscar produto")} aria-label={t("Buscar produto")} value={q} disabled={dirty} onChange={(e) => setQ(e.target.value)} />
          <div className="ml-auto flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-y-1">
              <Label size="xsmall" htmlFor="pct">{t("Ajustar em %")}</Label>
              <Input id="pct" className="w-24 text-right" inputMode="text" value={percent} onChange={(e) => setPercent(e.target.value)} />
            </div>
            <div className="flex flex-col gap-y-1">
              <Label size="xsmall" htmlFor="end">{t("Final do preço")}</Label>
              <Select value={rounding} onValueChange={(v) => setRounding(v as Rounding)}>
                <Select.Trigger id="end" className="w-40"><Select.Value /></Select.Trigger>
                <Select.Content>
                  <Select.Item value="none">{t("Sem arredondar")}</Select.Item>
                  <Select.Item value="90">{t("Terminar em ,90")}</Select.Item>
                  <Select.Item value="00">{t("Terminar em ,00")}</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <Button variant="secondary" disabled={!picked.size} onClick={applyPercent}>{picked.size ? t("Ajustar marcados ({0})", picked.size) : t("Marque os produtos")}</Button>
          </div>
        </div>
      </Container>

      <Container className="overflow-x-auto p-0">
        {failed ? (
          <div className="flex flex-col items-start gap-y-3 px-6 py-8">
            <Text>{t("Não foi possível carregar os preços.")}</Text>
            <Button variant="secondary" onClick={() => void load()}>{t("Tentar de novo")}</Button>
          </div>
        ) : !data ? (
          <Text className="text-ui-fg-subtle px-6 py-8">{t("Carregando…")}</Text>
        ) : !products.length ? (
          <Text className="px-6 py-8">{search ? t("Nenhum produto com esse nome.") : t("Cadastre um produto para ver os preços aqui.")}</Text>
        ) : (
          <ul className="divide-y">
            <li className="flex items-center gap-x-4 px-6 py-3">
              <Checkbox checked={all} onCheckedChange={() => setPicked(all ? new Set() : new Set(products.map((p) => p.id)))} aria-label={t("Marcar todos")} />
              <Text size="small" className="text-ui-fg-subtle">{t("Marcar todos")}</Text>
            </li>
            {products.map((p) => {
              const texts = new Set(p.variants.map(current)), same = texts.size <= 1, many = p.variants.length > 1, shown = open.has(p.id)
              return (
                <li key={p.id} className="px-6 py-3">
                  <div className="flex items-center gap-x-4">
                    <Checkbox checked={picked.has(p.id)} onCheckedChange={() => setPicked((s) => flip(s, p.id))} aria-label={t("Marcar {0}", p.title)} />
                    {p.thumbnail ? <img src={p.thumbnail} alt="" className="h-14 w-11 flex-none rounded-md object-cover" /> : <span className="bg-ui-bg-component h-14 w-11 flex-none rounded-md" />}
                    <div className="min-w-0 flex-1">
                      <Text weight="plus" className="truncate">{p.title}</Text>
                      <div className="flex items-center gap-x-2">
                        {many && (
                          <button type="button" className="text-ui-fg-interactive txt-small min-h-8" aria-expanded={shown} onClick={() => setOpen((s) => flip(s, p.id))}>
                            {shown ? t("Fechar variações") : t("{0} variações", p.variants.length)}
                          </button>
                        )}
                        {p.status !== "published" && <Badge size="2xsmall">{t("Rascunho")}</Badge>}
                      </div>
                    </div>
                    {p.variants.length > 0 && (same ? field(p.variants, t("Preço de {0}", p.title)) : <Text size="small" className="text-ui-fg-subtle">{t("Preços diferentes")}</Text>)}
                  </div>
                  {shown && (
                    <ul className="mt-2 flex flex-col gap-y-2 pl-9">
                      {p.variants.map((v) => (
                        <li key={v.id} className="flex items-center justify-between gap-x-4">
                          <Text size="small">{v.title}{v.sku && <span className="text-ui-fg-subtle"> {v.sku}</span>}</Text>
                          {field([v], t("Preço de {0}", `${p.title} ${v.title}`))}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Container>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-x-4">
          <Button variant="secondary" disabled={page === 0 || dirty} onClick={() => setPage((x) => x - 1)}>{t("Anterior")}</Button>
          <Text size="small">{t("Página {0} de {1}", page + 1, pages)}</Text>
          <Button variant="secondary" disabled={page + 1 >= pages || dirty} onClick={() => setPage((x) => x + 1)}>{t("Próxima")}</Button>
        </div>
      )}
      {dirty && (
        <div role="region" aria-label={t("Alterações não salvas")} className="bg-ui-bg-base shadow-elevation-flyout sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-xl px-6 py-3">
          <Text weight="plus" className="mr-auto" aria-live="polite">{changes.length === 1 ? t("1 preço mudou") : t("{0} preços mudaram", changes.length)}</Text>
          <Button variant="secondary" disabled={saving} onClick={() => setEdits({})}>{t("Descartar")}</Button>
          <Button disabled={invalid || saving} isLoading={saving} onClick={() => void save()}>{t("Salvar preços")}</Button>
        </div>
      )}
    </div>
  )
}

export const config = defineRouteConfig({ label: "Preços rápidos", translationNs: "loja", rank: 1, icon: CurrencyDollar })

export default PricesPage
