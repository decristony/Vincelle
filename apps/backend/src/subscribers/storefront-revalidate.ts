import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { notifyStorefront } from "../lib/storefront-notify"
import { APPEARANCE_PUBLISHED_EVENT } from "../workflows/storefront-settings"

/**
 * Avisa a loja (Next.js) para atualizar o cache logo após publicar a aparência
 * ou alterar produtos/categorias/coleções. Sem STOREFRONT_URL configurado, a loja
 * se atualiza sozinha pelo tempo de cache (60 s).
 */
const TAGS: Record<string, string[]> = {
  [APPEARANCE_PUBLISHED_EVENT]: ["appearance"],
  "product.created": ["products"],
  "product.updated": ["products"],
  "product.deleted": ["products"],
  "product-variant.updated": ["products"],
  "product-category.created": ["categories"],
  "product-category.updated": ["categories"],
  "product-category.deleted": ["categories"],
  "product-collection.created": ["collections"],
  "product-collection.updated": ["collections"],
  "product-collection.deleted": ["collections"],
}

export default async function storefrontRevalidate({ event, container }: SubscriberArgs<unknown>) {
  await notifyStorefront(TAGS[event.name] ?? [], container.resolve(ContainerRegistrationKeys.LOGGER), event.name)
}

export const config: SubscriberConfig = { event: Object.keys(TAGS) }
