import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArrowUturnLeft, Eye, Swatch } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Tabs, Text, toast, usePrompt } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { formatDate } from "../../lib/import-api"
import { api, AppearanceError, saveDraft, type Appearance, type AppearanceState, type FieldError } from "../../lib/storefront-api"
import { BannersSection } from "./components/banners-section"
import { ColorsSection } from "./components/colors-section"
import { PagesSection } from "./components/pages-section"
import { TextsSection } from "./components/texts-section"
import { t } from "../../lib/i18n"

/** Caminhos de erro "banners.N.campo" viram "banner:<id>.campo" (a ordem muda enquanto o dono edita). */
function errorMap(errors: FieldError[], sent: Appearance) {
  const out: Record<string, string> = {}
  for (const e of errors) {
    const m = /^banners\.(\d+)(\..+)?$/.exec(e.path)
    const b = m ? sent.banners?.[Number(m[1])] : null
    out[b ? `banner:${b.id}${m![2] ?? ""}` : e.path] = e.message
  }
  return out
}

/**
 * Aparência da loja: o que o DONO da loja pode mudar sem saber HTML/CSS
 * (banners, cores principais, textos e páginas). O design e o layout são do tema da agência.
 */
const StorefrontAppearancePage = () => {
  const [state, setState] = useState<AppearanceState | null>(null)
  const [draft, setDraft] = useState<Appearance>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState<null | "save" | "publish" | "preview" | "discard">(null)
  const prompt = usePrompt()

  const apply = useCallback((s: AppearanceState) => {
    setState(s)
    setDraft(s.draft ?? {})
    setErrors({})
  }, [])

  const load = useCallback(() => {
    setLoadError(null)
    api<AppearanceState>("/admin/storefront/appearance").then(apply).catch((e: Error) => setLoadError(e.message))
  }, [apply])
  useEffect(load, [load])

  const dirty = useMemo(() => !!state && JSON.stringify(draft) !== JSON.stringify(state.draft ?? {}), [draft, state])

  // Aviso ao sair da página com alterações não salvas
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", h)
    return () => window.removeEventListener("beforeunload", h)
  }, [dirty])

  async function save(): Promise<boolean> {
    try {
      apply(await saveDraft(draft))
      return true
    } catch (e) {
      if (e instanceof AppearanceError && e.errors.length) {
        setErrors(errorMap(e.errors, draft))
        toast.error(t("Há campos para corrigir"), { description: e.errors.map((x) => x.message).slice(0, 3).join(" ") })
      } else toast.error((e as Error).message)
      return false
    }
  }

  async function run(kind: NonNullable<typeof busy>, fn: () => Promise<void>) {
    setBusy(kind)
    try {
      await fn()
    } finally {
      setBusy(null)
    }
  }

  const onSave = () => run("save", async () => {
    if (await save()) toast.success(t("Rascunho salvo"), { description: t("Ainda não aparece na loja. Publique quando estiver pronto.") })
  })

  const onPreview = () => run("preview", async () => {
    if (dirty && !(await save())) return
    const r = await api<{ preview_url: string | null }>("/admin/storefront/appearance/preview-token", { method: "POST" })
    if (!r.preview_url) {
      toast.warning(t("Prévia indisponível"), { description: t("Endereço da loja (STOREFRONT_URL) não configurado no servidor.") })
      return
    }
    window.open(r.preview_url, "_blank", "noopener")
  })

  const onPublish = () => run("publish", async () => {
    if (dirty && !(await save())) return
    const ok = await prompt({
      title: t("Publicar na loja?"),
      description: t("As alterações passam a aparecer para os clientes em alguns segundos. Você pode voltar para a versão anterior depois."),
      confirmText: t("Publicar"),
      cancelText: t("Cancelar"),
      variant: "confirmation",
    })
    if (!ok) return
    try {
      apply(await api<AppearanceState>("/admin/storefront/appearance/publish", { method: "POST" }))
      toast.success(t("Publicado na loja"))
    } catch (e) {
      toast.error((e as Error).message)
    }
  })

  const onDiscard = () => run("discard", async () => {
    const ok = await prompt({
      title: t("Descartar alterações?"),
      description: t("O rascunho volta a ser igual ao que está publicado na loja."),
      confirmText: t("Descartar"),
      cancelText: t("Cancelar"),
    })
    if (!ok) return
    apply(await api<AppearanceState>("/admin/storefront/appearance/discard", { method: "POST" }))
    toast.success(t("Alterações descartadas"))
  })

  const onRestore = (version: number) => run("discard", async () => {
    const ok = await prompt({
      title: t("Voltar para a versão {0}?", version),
      description: t("Ela vira o rascunho. Confira e publique para valer na loja."),
      confirmText: t("Voltar"),
      cancelText: t("Cancelar"),
      variant: "confirmation",
    })
    if (!ok) return
    apply(await api<AppearanceState>("/admin/storefront/appearance/restore", { method: "POST", body: JSON.stringify({ version }) }))
    toast.success(t("Versão {0} carregada no rascunho", version))
  })

  if (loadError) {
    return (
      <Container className="flex flex-col gap-y-2 px-6 py-6">
        <Heading level="h1">{t("Aparência da loja")}</Heading>
        <Text size="small" className="text-ui-fg-error">{loadError}</Text>
        <div><Button size="small" variant="secondary" onClick={load}>{t("Tentar de novo")}</Button></div>
      </Container>
    )
  }
  if (!state) {
    return <Container className="px-6 py-6"><Text size="small" className="text-ui-fg-subtle">{t("Carregando…")}</Text></Container>
  }

  const pending = dirty || state.has_unpublished_changes
  const counts = {
    banners: draft.banners?.length ?? 0,
  }

  return (
    <div className="flex flex-col gap-y-3">
      <Container className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div>
          <div className="flex items-center gap-x-2">
            <Heading level="h1">{t("Aparência da loja")}</Heading>
            {pending ? (
              <Badge size="2xsmall" color="orange">{dirty ? t("Alterações não salvas") : t("Rascunho não publicado")}</Badge>
            ) : (
              <Badge size="2xsmall" color="green">{t("Tudo publicado")}</Badge>
            )}
          </div>
          <Text size="small" className="text-ui-fg-subtle">
            {t("Tema:")}{" "}{state.manifest.name}.{" "}
            {state.published_at ? t("Última publicação: {0} (versão {1}).", formatDate(state.published_at), state.version) : t("Ainda não publicado: a loja usa o padrão do tema.")}
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          {state.has_unpublished_changes && (
            <Button size="small" variant="transparent" onClick={onDiscard} isLoading={busy === "discard"} disabled={!!busy}>
              {t("Descartar")}
            </Button>
          )}
          <Button size="small" variant="secondary" onClick={onPreview} isLoading={busy === "preview"} disabled={!!busy}>
            <Eye />{" "}{t("Pré-visualizar")}
          </Button>
          <Button size="small" variant="secondary" onClick={onSave} isLoading={busy === "save"} disabled={!!busy || !dirty}>
            {t("Salvar rascunho")}
          </Button>
          <Button size="small" onClick={onPublish} isLoading={busy === "publish"} disabled={!!busy || !pending}>
            {t("Publicar")}
          </Button>
        </div>
      </Container>

      <Container className="px-6 py-4">
        <Tabs defaultValue="banners">
          <Tabs.List>
            <Tabs.Trigger value="banners">Banners{counts.banners ? ` (${counts.banners})` : ""}</Tabs.Trigger>
            <Tabs.Trigger value="colors">{t("Cores")}</Tabs.Trigger>
            <Tabs.Trigger value="texts">{t("Textos")}</Tabs.Trigger>
            <Tabs.Trigger value="pages">{t("Páginas")}</Tabs.Trigger>
            <Tabs.Trigger value="history">{t("Histórico")}</Tabs.Trigger>
          </Tabs.List>
          <div className="pt-6">
            <Tabs.Content value="banners">
              <BannersSection manifest={state.manifest} banners={draft.banners ?? []} errors={errors} onChange={(banners) => setDraft({ ...draft, banners })} />
            </Tabs.Content>
            <Tabs.Content value="colors">
              <ColorsSection manifest={state.manifest} colors={draft.colors ?? {}} errors={errors} onChange={(colors) => setDraft({ ...draft, colors })} />
            </Tabs.Content>
            <Tabs.Content value="texts">
              <TextsSection manifest={state.manifest} texts={draft.texts ?? {}} errors={errors} onChange={(texts) => setDraft({ ...draft, texts })} />
            </Tabs.Content>
            <Tabs.Content value="pages">
              <PagesSection manifest={state.manifest} pages={draft.pages ?? {}} errors={errors} onChange={(pages) => setDraft({ ...draft, pages })} />
            </Tabs.Content>
            <Tabs.Content value="history">
              <div className="flex flex-col gap-y-3">
                <Text size="small" className="text-ui-fg-subtle">{t("Cada publicação vira uma versão. Volte para uma anterior se algo não ficou bom.")}</Text>
                {state.history.length === 0 ? (
                  <Text size="small" className="text-ui-fg-muted">{t("Nenhuma publicação ainda.")}</Text>
                ) : (
                  <div className="divide-y rounded-lg border">
                    {state.history.map((h) => (
                      <div key={h.id} className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-x-2">
                          <Text size="small" weight="plus">{t("Versão")}{" "}{h.version}</Text>
                          {h.version === state.version && <Badge size="2xsmall" color="green">{t("No ar")}</Badge>}
                          <Text size="small" className="text-ui-fg-subtle">{formatDate(h.created_at)}</Text>
                        </div>
                        {h.version !== state.version && (
                          <Button size="small" variant="secondary" onClick={() => onRestore(h.version)} disabled={!!busy}>
                            <ArrowUturnLeft />{" "}{t("Voltar para esta")}
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Tabs.Content>
          </div>
        </Tabs>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Aparência da loja",
  translationNs: "loja",
  rank: 2,
  icon: Swatch,
})

export default StorefrontAppearancePage
