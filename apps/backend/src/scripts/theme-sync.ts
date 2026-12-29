import type { ExecArgs } from "@medusajs/framework/types"
import { notifyStorefront } from "../lib/storefront-notify"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { getSetting, loadThemeFile, MANIFEST_KEY } from "../modules/storefront-settings/settings"
import { saveStorefrontSettingWorkflow } from "../workflows/storefront-settings"

/**
 * Grava no banco o manifesto do tema (clients/<STORE_CLIENT>/theme.json): o que o dono
 * pode editar em "Aparência da loja". Rodar depois de alterar o theme.json.
 */
export async function syncTheme(container: ExecArgs["container"], client?: string) {
  const { file, manifest } = loadThemeFile(client)
  const row = await getSetting(container, MANIFEST_KEY)
  await saveStorefrontSettingWorkflow(container).run({
    input: { key: MANIFEST_KEY, published: manifest as unknown as Record<string, unknown>, version: (row?.version ?? 0) + 1 },
  })
  return { file, manifest }
}

export default async function themeSyncScript({ container, args }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { file, manifest } = await syncTheme(container, args?.[0])
  logger.info(
    `Tema "${manifest.name}" sincronizado (${file}): ${manifest.colors.length} cores, ${manifest.banners.length} posições de banner, ${manifest.texts.length} textos, ${manifest.pages.length} páginas.`
  )
  // A loja em execução passa a usar o tema novo na próxima visita
  if (await notifyStorefront(["appearance"], logger, "theme:sync")) logger.info("Loja avisada: o tema novo já aparece na próxima visita.")
}
