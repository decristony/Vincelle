import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { checkImage } from "../../../../modules/product-import/core"
import { uploadImage } from "../../../../modules/product-import/images/store"

/** Envio de imagem de banner: confere o tipo real do arquivo e as dimensões antes de guardar. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const file = (req as unknown as { file?: { buffer: Buffer } }).file
  if (!file?.buffer?.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Envie uma imagem.")
  const checked = checkImage(file.buffer)
  if (!checked.ok) throw new MedusaError(MedusaError.Types.INVALID_DATA, `Imagem recusada: ${checked.reason}.`)
  const { url } = await uploadImage(req.scope, checked.image, file.buffer, "banners")
  res.json({ image: { url, width: checked.image.width, height: checked.image.height, size: checked.image.size } })
}
