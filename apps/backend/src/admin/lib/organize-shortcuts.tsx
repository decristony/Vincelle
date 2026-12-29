import { ArrowUpRightOnBox } from "@medusajs/icons"
import { Button, Text } from "@medusajs/ui"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { useHref } from "react-router-dom"
import { t } from "./i18n"

/**
 * Atalhos em "Organizar" (produto): abrem a criação de tipo, coleção e tag em outra aba, para não
 * perder o que já foi preenchido. Ao voltar para esta aba, as listas são recarregadas.
 */
export const OrganizeShortcuts = () => {
  const queryClient = useQueryClient()
  const links = [
    { label: t("Criar tipo"), href: useHref("/settings/product-types/create") },
    { label: t("Criar coleção"), href: useHref("/collections/create") },
    { label: t("Criar tag"), href: useHref("/settings/product-tags/create") },
  ]

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return
      // Chaves de consulta do painel do Medusa (hooks/api/product-types, collections e tags)
      for (const key of ["product_types", "collections", "tags"]) void queryClient.invalidateQueries({ queryKey: [key] })
    }
    document.addEventListener("visibilitychange", refresh)
    return () => document.removeEventListener("visibilitychange", refresh)
  }, [queryClient])

  return (
    <div data-organize-shortcuts className="flex flex-col gap-y-2">
      {/* O painel põe campos extras no fim da aba; sobe os atalhos para ficarem à vista, antes dos campos */}
      <style>{"div:has(> div > [data-organize-shortcuts]) { order: -1 }"}</style>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => (
          <Button key={l.href} size="small" variant="secondary" type="button" asChild>
            <a href={l.href} target="_blank" rel="noreferrer">
              {l.label} <ArrowUpRightOnBox />
            </a>
          </Button>
        ))}
      </div>
      <Text size="xsmall" className="text-ui-fg-subtle">
        {t("Abre em outra aba. Salve lá, volte para cá e escolha na lista: o que você já preencheu continua aqui.")}
      </Text>
    </div>
  )
}
