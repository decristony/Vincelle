import { model } from "@medusajs/framework/utils"

/** Histórico de publicações (para desfazer: "voltar para a versão X"). */
const StorefrontSettingVersion = model
  .define("storefront_setting_version", {
    id: model.id({ prefix: "sfver" }).primaryKey(),
    key: model.text(),
    version: model.number(),
    data: model.json(),
    published_by: model.text().nullable(),
  })
  .indexes([{ on: ["key", "version"], unique: true }])

export default StorefrontSettingVersion
