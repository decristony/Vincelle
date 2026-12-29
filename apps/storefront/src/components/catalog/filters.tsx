import Link from "next/link"
import { SORTS, type SortKey } from "@/lib/medusa/catalog"

type Props = { basePath: string; params: { q?: string; sort?: SortKey; min?: string; max?: string; estoque?: string }; count: number }

/** Filtros e ordenação em formulário comum (funciona sem JavaScript; URL compartilhável). */
export function CatalogFilters({ basePath, params, count, compact = false }: Props & { compact?: boolean }) {
  const active = !!(params.min || params.max || params.estoque)
  const form = (
    <form action={basePath} className="border-line flex flex-wrap items-end gap-x-4 gap-y-3 border-y py-4">
      {params.q && <input type="hidden" name="q" value={params.q} />}
      <p className="text-muted mr-auto self-center text-sm" aria-live="polite">{count === 1 ? "1 produto" : `${count} produtos`}</p>
      <div className="flex items-end gap-2">
        <label className="flex flex-col gap-1 text-sm">
          Preço de
          <input name="min" inputMode="decimal" defaultValue={params.min} className="sf-field !min-h-10 w-24 !py-1.5" placeholder="R$" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          até
          <input name="max" inputMode="decimal" defaultValue={params.max} className="sf-field !min-h-10 w-24 !py-1.5" placeholder="R$" />
        </label>
      </div>
      <label className="flex min-h-10 items-center gap-2 text-sm">
        <input type="checkbox" name="estoque" value="1" defaultChecked={params.estoque === "1"} className="h-4 w-4 accent-[var(--sf-primary)]" />
        Só disponíveis
      </label>
      {compact ? (
        <fieldset className="bt-sort">
          <legend>Ordenar por</legend>
          {SORTS.map((s) => <label key={s.key}><input type="radio" name="ordem" value={s.key} defaultChecked={s.key === (params.sort ?? "relevancia")} /><span>{s.label}</span></label>)}
        </fieldset>
      ) : (
        <label className="flex flex-col gap-1 text-sm">
          Ordenar por
          <select name="ordem" defaultValue={params.sort ?? "relevancia"} className="sf-field !min-h-10 !py-1.5">
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
      )}
      <button type="submit" className="sf-btn !min-h-10 !py-1.5">Aplicar</button>
      {active && <Link href={params.q ? `${basePath}?q=${encodeURIComponent(params.q)}` : basePath} className="sf-link self-center text-sm">Limpar filtros</Link>}
    </form>
  )
  if (!compact) return form
  return (
    <details className="bt-filters" open={active}>
      <summary>
        <span>{count === 1 ? "1 peça" : `${count} peças`}</span>
        <span className="bt-filters-open">Filtrar e ordenar</span>
      </summary>
      {form}
    </details>
  )
}

export function Pagination({ basePath, page, pages, query }: { basePath: string; page: number; pages: number; query: Record<string, string | undefined> }) {
  if (pages <= 1) return null
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...query, pagina: p > 1 ? String(p) : undefined }).filter(([, v]) => v) as [string, string][])
    const s = q.toString()
    return s ? `${basePath}?${s}` : basePath
  }
  return (
    <nav aria-label="Páginas" className="flex items-center justify-center gap-4 py-10">
      {page > 1 ? <Link href={href(page - 1)} className="sf-btn sf-btn-ghost" rel="prev">Anterior</Link> : <span />}
      <span className="text-sm">Página {page} de {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className="sf-btn sf-btn-ghost" rel="next">Próxima</Link> : <span />}
    </nav>
  )
}
