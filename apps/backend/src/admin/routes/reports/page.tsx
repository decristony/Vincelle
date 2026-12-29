import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArrowDownTray, DocumentText } from "@medusajs/icons"
import { Button, Container, Heading, Input, Label, Text } from "@medusajs/ui"
import { useState } from "react"
import { url } from "../../lib/import-api"
import { t } from "../../lib/i18n"

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })

/** Relatórios para baixar (abre no Excel). */
const ReportsPage = () => {
  const [from, setFrom] = useState(daysAgo(29))
  const [to, setTo] = useState(today())
  const valid = from && to && from <= to

  return (
    <div className="flex flex-col gap-y-3">
      <div>
        <Heading level="h1">{t("Relatórios")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {t("Baixe os dados da loja em planilha (CSV para Excel).")}
        </Text>
      </div>
      <Container className="flex flex-col gap-y-4 px-6 py-4">
        <div>
          <Heading level="h2">{t("Vendas por período")}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {t("Um pedido por linha: data, número, e-mail, status, pagamento, envio, itens e total. Período máximo de 1 ano.")}
          </Text>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-y-1">
            <Label size="xsmall" htmlFor="from">
              {t("De")}
            </Label>
            <Input id="from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="flex flex-col gap-y-1">
            <Label size="xsmall" htmlFor="to">
              {t("Até")}
            </Label>
            <Input id="to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
          <Button disabled={!valid} asChild={!!valid}>
            {valid ? (
              <a href={url(`/admin/reports/sales?from=${from}&to=${to}`)} download>
                <ArrowDownTray />{" "}{t("Baixar CSV")}
              </a>
            ) : (
              <span>{t("Baixar CSV")}</span>
            )}
          </Button>
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Relatórios",
  translationNs: "loja",
  rank: 4,
  icon: DocumentText,
})

export default ReportsPage
