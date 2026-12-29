/**
 * Leitura e regras de negócio das configurações da vitrine (usado pelas rotas e scripts).
 * Mutações sempre por workflow (src/workflows/storefront-settings.ts).
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import fs from "node:fs"
import path from "node:path"
import { STOREFRONT_SETTINGS_MODULE } from "."
import { parseManifest, resolveAppearance, type Appearance, type ThemeManifest } from "./core"
import type StorefrontSettingsModuleService from "./service"
import { ownStoragePrefixes } from "../product-import/images/store"

export const MANIFEST_KEY = "manifest"
export const APPEARANCE_KEY = "appearance"

function service(container: MedusaContainer): StorefrontSettingsModuleService {
  return container.resolve(STOREFRONT_SETTINGS_MODULE)
}

export async function getSetting(container: MedusaContainer, key: string) {
  const [row] = await service(container).listStorefrontSettings({ key })
  return row ?? null
}

/** Manifesto do tema guardado no banco. Sem ele a loja não tem o que mostrar no painel. */
export async function getManifest(container: MedusaContainer): Promise<ThemeManifest> {
  const row = await getSetting(container, MANIFEST_KEY)
  if (!row?.published) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Tema da loja ainda não configurado. Rode: npm run theme:sync -w apps/backend"
    )
  }
  return parseManifest(row.published)
}

export async function listVersions(container: MedusaContainer, key = APPEARANCE_KEY) {
  return service(container).listStorefrontSettingVersions(
    { key },
    { select: ["id", "version", "published_by", "created_at"], order: { version: "DESC" }, take: 30 }
  )
}

export async function getVersion(container: MedusaContainer, version: number, key = APPEARANCE_KEY) {
  const [row] = await service(container).listStorefrontSettingVersions({ key, version })
  if (!row) throw new MedusaError(MedusaError.Types.NOT_FOUND, `Versão ${version} não encontrada.`)
  return row
}

/** A imagem do banner precisa estar no armazenamento da própria loja (enviada pelo painel). */
export function isOwnImage(url: string) {
  return ownStoragePrefixes().some((p) => url.startsWith(p))
}

export async function resolvedAppearance(container: MedusaContainer, which: "published" | "draft" = "published") {
  const manifest = await getManifest(container)
  const row = await getSetting(container, APPEARANCE_KEY)
  const data = (which === "draft" ? row?.draft ?? row?.published : row?.published) as Appearance | null
  return { ...resolveAppearance(manifest, data), version: row?.version ?? 0, published_at: row?.published_at ?? null }
}

/** Lê o theme.json do cliente (clients/<cliente>/theme.json). */
export function loadThemeFile(client = process.env.STORE_CLIENT || "_template", root = process.cwd()) {
  if (!/^[a-z0-9_][a-z0-9_-]{0,60}$/.test(client)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `Nome de cliente inválido: ${client}`)
  }
  const candidates = [path.resolve(root, "clients", client, "theme.json"), path.resolve(root, "../../clients", client, "theme.json")]
  const file = candidates.find((f) => fs.existsSync(f))
  if (!file) throw new MedusaError(MedusaError.Types.NOT_FOUND, `theme.json não encontrado para o cliente "${client}".`)
  return { file, manifest: parseManifest(JSON.parse(fs.readFileSync(file, "utf8"))) }
}
