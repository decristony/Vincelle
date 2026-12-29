import type { MetadataRoute } from "next"
import { BASE_URL } from "@/lib/config"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/carrinho", "/checkout", "/conta", "/favoritos", "/api/", "/busca"] },
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
