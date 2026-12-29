import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { validateAppearance, type Appearance } from "../../../../modules/storefront-settings/core"
import { APPEARANCE_KEY, getManifest, getSetting, isOwnImage, listVersions } from "../../../../modules/storefront-settings/settings"
import { saveStorefrontSettingWorkflow } from "../../../../workflows/storefront-settings"
import { appearanceBodySchema } from "../validators"

export async function appearanceState(req: AuthenticatedMedusaRequest) {
  const [manifest, row, history] = await Promise.all([getManifest(req.scope), getSetting(req.scope, APPEARANCE_KEY), listVersions(req.scope)])
  const published = (row?.published ?? {}) as Appearance
  const draft = (row?.draft ?? published) as Appearance
  return {
    manifest,
    draft,
    published,
    has_unpublished_changes: JSON.stringify(draft) !== JSON.stringify(published),
    version: row?.version ?? 0,
    published_at: row?.published_at ?? null,
    history,
  }
}

/** Estado completo da tela "Aparência da loja". */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(await appearanceState(req))
}

/** Salva o rascunho (não aparece na loja até publicar). Erros voltam por campo. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const parsed = appearanceBodySchema.safeParse(req.body)
  if (!parsed.success) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Dados inválidos.")
  const manifest = await getManifest(req.scope)
  const result = validateAppearance(manifest, parsed.data as Appearance, { ownImage: isOwnImage })
  if (!result.ok) {
    res.status(400).json({ type: "invalid_data", message: "Corrija os campos destacados.", errors: result.errors })
    return
  }
  await saveStorefrontSettingWorkflow(req.scope).run({
    input: { key: APPEARANCE_KEY, draft: result.value as Record<string, unknown>, updated_by: req.auth_context.actor_id },
  })
  res.json(await appearanceState(req))
}
