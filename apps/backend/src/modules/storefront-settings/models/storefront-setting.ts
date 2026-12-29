import { model } from "@medusajs/framework/utils"

/**
 * Configuração da vitrine editada pelo painel. Uma linha por chave:
 * - "manifest": o que o tema permite editar (vem do theme.json do cliente, só a agência altera);
 * - "appearance": rascunho e versão publicada das escolhas do dono da loja.
 */
const StorefrontSetting = model.define("storefront_setting", {
  id: model.id({ prefix: "sfset" }).primaryKey(),
  key: model.text().unique(),
  draft: model.json().nullable(),
  published: model.json().nullable(),
  version: model.number().default(0),
  published_at: model.dateTime().nullable(),
  updated_by: model.text().nullable(),
})

export default StorefrontSetting
