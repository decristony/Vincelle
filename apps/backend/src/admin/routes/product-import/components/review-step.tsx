import { ArrowDownTray, PencilSquare, Photo, Trash } from "@medusajs/icons"
import {
  Badge,
  Button,
  Container,
  Drawer,
  Heading,
  IconButton,
  Input,
  Label,
  Prompt,
  Select,
  Table,
  Tabs,
  Text,
  toast,
} from "@medusajs/ui"
import { useRef, useState } from "react"
import { api, MODES, url, type ImportMode, type Preview, type RowIssue } from "../../../lib/import-api"
import { locale, t } from "../../../lib/i18n"

type Props = {
  preview: Preview
  onChange: (p: Preview) => void
  onMapping: () => void
  onConfirmed: (jobId: string) => void
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "red" | "orange" | "green" }) {
  const color = tone === "red" ? "text-ui-fg-error" : tone === "orange" ? "text-ui-tag-orange-text" : tone === "green" ? "text-ui-tag-green-text" : ""
  return (
    <div className="flex flex-col rounded-lg border px-4 py-3">
      <Text size="xsmall" className="text-ui-fg-subtle">
        {label}
      </Text>
      <Text size="xlarge" weight="plus" className={color}>
        {value.toLocaleString(locale())}
      </Text>
    </div>
  )
}

/** Pré-visualização: resumo, problemas por linha (com correção), alterações previstas, imagens e confirmação. */
export function ReviewStep({ preview, onChange, onMapping, onConfirmed }: Props) {
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<RowIssue | null>(null)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const zipInput = useRef<HTMLInputElement>(null)
  const s = preview.summary
  const id = preview.job.id
  const toImport = (s?.productsToCreate ?? 0) + (s?.productsToUpdate ?? 0)

  const call = async (fn: () => Promise<Preview>, ok?: string) => {
    setBusy(true)
    try {
      const p = await fn()
      onChange(p)
      if (ok) toast.success(ok)
    } catch (e) {
      toast.error(t("Não foi possível concluir"), { description: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  const setMode = (mode: ImportMode) =>
    call(() => api<Preview>(`/admin/product-import/${id}`, { method: "POST", body: JSON.stringify({ mode }) }))

  const sendZip = (file: File | undefined) => {
    if (!file) return
    const form = new FormData()
    form.append("file", file)
    return call(() => api<Preview>(`/admin/product-import/${id}/images`, { method: "POST", body: form }), t("Imagens recebidas"))
  }

  const saveRow = () => {
    if (!editing) return
    const row = editing
    setEditing(null)
    return call(
      () =>
        api<Preview>(`/admin/product-import/${id}`, {
          method: "POST",
          body: JSON.stringify({ rows: [{ row_number: row.rowNumber, cells: draft }] }),
        }),
      t("Linha {0} corrigida", row.rowNumber)
    )
  }

  const confirm = async () => {
    setBusy(true)
    try {
      await api(`/admin/product-import/${id}/confirm`, { method: "POST", body: "{}" })
      onConfirmed(id)
    } catch (e) {
      toast.error(t("Não foi possível iniciar"), { description: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  if (preview.mapping_problems.length || !s) {
    return (
      <Container className="flex flex-col gap-y-3 px-6 py-4">
        <Heading level="h2">{t("Falta conferir as colunas")}</Heading>
        {preview.mapping_problems.map((m) => (
          <Text key={m} size="small" className="text-ui-fg-error">
            {m}
          </Text>
        ))}
        <Button className="w-fit" onClick={onMapping}>
          {t("Conferir colunas")}
        </Button>
      </Container>
    )
  }

  const invalid = preview.issues.filter((r) => r.status === "invalid")
  const warnings = preview.issues.filter((r) => r.status === "warning")

  const issueTable = (rows: RowIssue[]) => (
    <Table>
      <Table.Header>
        <Table.Row>
          <Table.HeaderCell className="w-20">{t("Linha")}</Table.HeaderCell>
          <Table.HeaderCell className="w-40">SKU</Table.HeaderCell>
          <Table.HeaderCell>{t("O que precisa de atenção")}</Table.HeaderCell>
          <Table.HeaderCell className="w-16" />
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map((r) => (
          <Table.Row key={r.rowNumber}>
            <Table.Cell>{r.rowNumber}</Table.Cell>
            <Table.Cell className="font-mono text-xs">{r.sku || "—"}</Table.Cell>
            <Table.Cell className="whitespace-normal py-2">
              <ul className="flex flex-col gap-y-0.5">
                {r.errors.map((e, i) => (
                  <li key={`e${i}`} className="text-ui-fg-error text-xs">
                    {e.column ? <strong>{e.column}: </strong> : null}
                    {e.message}
                  </li>
                ))}
                {r.warnings.map((w, i) => (
                  <li key={`w${i}`} className="text-ui-fg-subtle text-xs">
                    {w.column ? <strong>{w.column}: </strong> : null}
                    {w.message}
                  </li>
                ))}
              </ul>
            </Table.Cell>
            <Table.Cell>
              <IconButton
                size="small"
                variant="transparent"
                aria-label={t("Corrigir linha {0}", r.rowNumber)}
                onClick={() => {
                  setDraft({ ...r.cells })
                  setEditing(r)
                }}
              >
                <PencilSquare />
              </IconButton>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  )

  return (
    <div className="flex flex-col gap-y-3">
      <Container className="divide-y p-0">
        <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-4">
          <div>
            <Heading level="h2">{t("3. Revisar antes de importar")}</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              {preview.job.file_name}{" "}{t("· nada foi gravado ainda.")}
            </Text>
          </div>
          <div className="flex w-72 flex-col gap-y-1">
            <Label size="xsmall">{t("Modo")}</Label>
            <Select size="small" value={preview.job.mode} onValueChange={(v) => setMode(v as ImportMode)} disabled={busy}>
              <Select.Trigger>
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                {MODES.map((m) => (
                  <Select.Item key={m.value} value={m.value}>
                    {t(m.label)}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 px-6 py-4 md:grid-cols-4 xl:grid-cols-7">
          <Stat label={t("Linhas")} value={s.rows} />
          <Stat label={t("Válidas")} value={s.valid} tone="green" />
          <Stat label={t("Com aviso")} value={s.warnings} tone="orange" />
          <Stat label={t("Com erro")} value={s.invalid} tone="red" />
          <Stat label={t("Produtos novos")} value={s.productsToCreate} />
          <Stat label={t("Produtos atualizados")} value={s.productsToUpdate} />
          <Stat label={t("Imagens")} value={s.images} />
        </div>
      </Container>

      <Container className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-x-3">
          <Photo className="text-ui-fg-subtle" />
          <div>
            <Text size="small" weight="plus">
              {t("Imagens (opcional)")}
            </Text>
            <Text size="xsmall" className="text-ui-fg-subtle">
              {preview.images
                ? t("{0}: {1} aceitas, {2} recusadas, {3} sem produto", preview.images.zip_name, preview.images.accepted, preview.images.rejected.length, preview.images.unmatched.length)
                : t("Envie um ZIP com fotos nomeadas pelo SKU ou handle (CAM-P-PR.jpg, CAM-P-PR-2.jpg…) ou use a coluna Imagens com links.")}
            </Text>
          </div>
        </div>
        <div className="flex gap-x-2">
          {preview.images && (
            <Button
              size="small"
              variant="transparent"
              disabled={busy}
              onClick={() =>
                call(() => api<Preview>(`/admin/product-import/${id}/images`, { method: "DELETE" }), t("Imagens removidas"))
              }
            >
              <Trash />{" "}{t("Remover")}
            </Button>
          )}
          <Button size="small" variant="secondary" isLoading={busy} onClick={() => zipInput.current?.click()}>
            {preview.images ? t("Trocar ZIP") : t("Enviar ZIP de imagens")}
          </Button>
          <input
            ref={zipInput}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={(e) => {
              void sendZip(e.target.files?.[0])
              e.target.value = ""
            }}
          />
        </div>
        {preview.images && (preview.images.rejected.length > 0 || preview.images.unmatched.length > 0) && (
          <div className="w-full">
            {preview.images.rejected.slice(0, 20).map((r) => (
              <Text key={r.name} size="xsmall" className="text-ui-fg-error">
                {r.name}: {r.reason}
              </Text>
            ))}
            {preview.images.unmatched.length > 0 && (
              <Text size="xsmall" className="text-ui-fg-subtle">
                {t("Sem produto correspondente:")}{" "}{preview.images.unmatched.slice(0, 30).join(", ")}
                {preview.images.unmatched.length > 30 ? "…" : ""}
              </Text>
            )}
          </div>
        )}
      </Container>

      <Container className="p-0">
        <Tabs defaultValue={invalid.length ? "errors" : "changes"}>
          <div className="px-6 pt-4">
            <Tabs.List>
              <Tabs.Trigger value="errors">{t("Com erro (")}{s.invalid})</Tabs.Trigger>
              <Tabs.Trigger value="warnings">{t("Com aviso (")}{s.warnings})</Tabs.Trigger>
              <Tabs.Trigger value="changes">{t("O que vai mudar (")}{toImport})</Tabs.Trigger>
            </Tabs.List>
          </div>
          <Tabs.Content value="errors" className="pt-3">
            {invalid.length ? (
              issueTable(invalid)
            ) : (
              <Text size="small" className="text-ui-fg-subtle px-6 pb-4">
                {t("Nenhuma linha com erro.")}
              </Text>
            )}
          </Tabs.Content>
          <Tabs.Content value="warnings" className="pt-3">
            {warnings.length ? (
              issueTable(warnings)
            ) : (
              <Text size="small" className="text-ui-fg-subtle px-6 pb-4">
                {t("Nenhum aviso.")}
              </Text>
            )}
          </Tabs.Content>
          <Tabs.Content value="changes" className="pt-3">
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell className="w-28">{t("Ação")}</Table.HeaderCell>
                  <Table.HeaderCell>{t("Produto")}</Table.HeaderCell>
                  <Table.HeaderCell>{t("Variantes")}</Table.HeaderCell>
                  <Table.HeaderCell className="w-24">{t("Imagens")}</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {preview.changes.map((c) => (
                  <Table.Row key={c.handle}>
                    <Table.Cell>
                      <Badge size="2xsmall" color={c.action === "create" ? "green" : "blue"}>
                        {c.action === "create" ? t("Criar") : t("Atualizar")}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <Text size="small" weight="plus">
                        {c.title ?? c.handle}
                      </Text>
                      <Text size="xsmall" className="text-ui-fg-subtle">
                        {c.handle}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-normal text-xs">
                      {c.variants
                        .slice(0, 6)
                        .map((v) => {
                          const opts = Object.values(v.options).join("/")
                          const price = v.price !== null ? ` R$ ${v.price.toFixed(2).replace(".", ",")}` : ""
                          const stock = v.stock !== null ? t(" · {0} un.", v.stock) : ""
                          return `${v.sku}${opts && opts !== "Único" ? ` (${opts})` : ""}${price}${stock}`
                        })
                        .join(" | ")}
                      {c.variants.length > 6 ? ` … +${c.variants.length - 6}` : ""}
                    </Table.Cell>
                    <Table.Cell>{c.images.length || "—"}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
            {preview.changes_truncated && (
              <Text size="xsmall" className="text-ui-fg-subtle px-6 py-2">
                {t("Mostrando os primeiros 500 produtos.")}
              </Text>
            )}
          </Tabs.Content>
        </Tabs>
      </Container>

      <Container className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex gap-x-2">
          <Button variant="secondary" onClick={onMapping} disabled={busy}>
            {t("Conferir colunas")}
          </Button>
          {s.invalid > 0 && (
            <Button variant="secondary" asChild>
              <a href={url(`/admin/product-import/${id}/errors`)} download>
                <ArrowDownTray />{" "}{t("Baixar linhas com erro (CSV)")}
              </a>
            </Button>
          )}
        </div>
        <Prompt variant="confirmation">
          <Prompt.Trigger asChild>
            <Button disabled={busy || toImport === 0}>{t("Importar")}{" "}{toImport.toLocaleString(locale())}{" "}{t("produto(s)")}</Button>
          </Prompt.Trigger>
          <Prompt.Content>
            <Prompt.Header>
              <Prompt.Title>{t("Confirmar importação?")}</Prompt.Title>
              <Prompt.Description>
                {s.productsToCreate}{" "}{t("produto(s) serão criados e")}{" "}{s.productsToUpdate}{" "}{t("atualizados.")}
                {s.invalid > 0 ? t(" {0} linha(s) com erro ficam de fora (baixe o CSV para corrigir e reenviar).", s.invalid) : ""}{" "}
                {t("A importação roda em segundo plano; você pode sair desta tela.")}
              </Prompt.Description>
            </Prompt.Header>
            <Prompt.Footer>
              <Prompt.Cancel>{t("Cancelar")}</Prompt.Cancel>
              <Prompt.Action onClick={confirm}>{t("Importar")}</Prompt.Action>
            </Prompt.Footer>
          </Prompt.Content>
        </Prompt>
      </Container>

      <Drawer open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>{t("Corrigir linha")}{" "}{editing?.rowNumber}</Drawer.Title>
          </Drawer.Header>
          <Drawer.Body className="flex flex-col gap-y-3 overflow-y-auto">
            {editing && (
              <ul className="flex flex-col gap-y-0.5">
                {[...editing.errors, ...editing.warnings].map((e, i) => (
                  <li key={i} className="text-xs text-ui-fg-subtle">
                    {e.column ? <strong>{e.column}: </strong> : null}
                    {e.message}
                  </li>
                ))}
              </ul>
            )}
            {preview.headers.map((h) => (
              <div key={h} className="flex flex-col gap-y-1">
                <Label size="xsmall" htmlFor={`cell-${h}`}>
                  {h}
                  {preview.mapping[h] ? "" : t(" (ignorada)")}
                </Label>
                <Input
                  id={`cell-${h}`}
                  size="small"
                  value={draft[h] ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d, [h]: e.target.value }))}
                />
              </div>
            ))}
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close asChild>
              <Button variant="secondary">{t("Cancelar")}</Button>
            </Drawer.Close>
            <Button onClick={saveRow}>{t("Salvar e validar")}</Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer>
    </div>
  )
}
