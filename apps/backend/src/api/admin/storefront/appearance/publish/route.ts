import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { validateAppearance, type Appearance } from "../../../../../modules/storefront-settings/core"
import { APPEARANCE_KEY, getManifest, getSetting, isOwnImage } from "../../../../../modules/storefront-settings/settings"
import { publishStorefrontSettingWorkflow } from "../../../../../workflows/storefront-settings"
import { appearanceState } from "../route"

/** Publica o rascunho: passa a valer na loja e entra no histórico. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const row = await getSetting(req.scope, APPEARANCE_KEY)
  const draft = (row?.draft ?? row?.published ?? {}) as Appearance
  // Revalida contra o tema atual (o tema pode ter mudado depois que o rascunho foi salvo)
  const result = validateAppearance(await getManifest(req.scope), draft, { ownImage: isOwnImage })
  if (!result.ok) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `Rascunho com erros: ${result.errors.map((e) => e.message).join(" ")}`)
  }
  await publishStorefrontSettingWorkflow(req.scope).run({
    input: {
      key: APPEARANCE_KEY,
      data: result.value as Record<string, unknown>,
      version: (row?.version ?? 0) + 1,
      actor: req.auth_context.actor_id ?? null,
    },
  })
  res.json(await appearanceState(req))
}
