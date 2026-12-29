/** Token curto para a loja mostrar o RASCUNHO (prévia) antes de publicar. Assinado com JWT_SECRET. */
import { MedusaError } from "@medusajs/framework/utils"
import crypto from "node:crypto"

const TTL_MS = 30 * 60 * 1000

function key() {
  const s = process.env.JWT_SECRET
  if (!s) throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "JWT_SECRET não configurado")
  return crypto.createHash("sha256").update(`storefront-preview:${s}`).digest()
}

export function createPreviewToken(now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ exp: now + TTL_MS })).toString("base64url")
  const sig = crypto.createHmac("sha256", key()).update(body).digest("base64url")
  return { token: `${body}.${sig}`, expires_at: new Date(now + TTL_MS).toISOString() }
}

export function verifyPreviewToken(token: unknown, now = Date.now()) {
  if (typeof token !== "string" || token.length > 500) return false
  const [body, sig] = token.split(".")
  if (!body || !sig) return false
  const expected = crypto.createHmac("sha256", key()).update(body).digest()
  const given = Buffer.from(sig, "base64url")
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return false
  try {
    const { exp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8"))
    return typeof exp === "number" && exp > now
  } catch {
    return false
  }
}
