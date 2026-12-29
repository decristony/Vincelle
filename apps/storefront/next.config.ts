import type { NextConfig } from "next"

/** Imagens: só do armazenamento da loja (S3/CDN) e do backend. Nada de domínio aleatório. */
function remotePatterns() {
  const urls = [process.env.MEDUSA_BACKEND_URL, process.env.NEXT_PUBLIC_IMAGE_HOSTS?.split(",")].flat().filter(Boolean) as string[]
  return urls.map((u) => {
    const url = new URL(u.trim())
    return { protocol: url.protocol.replace(":", "") as "http" | "https", hostname: url.hostname, port: url.port || undefined }
  })
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
]

const config: NextConfig = {
  poweredByHeader: false,
  // Sem o selo do Next no canto: ele cobria o menu do celular ao mostrar a loja em desenvolvimento
  devIndicators: false,
  // Pasta de build por marca: permite uma marca compilar sem apagar a .next de outra loja rodando. Padrão: .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: remotePatterns(),
    // Foto nova no painel ganha nome novo, então a convertida pode ficar guardada 31 dias
    minimumCacheTTL: 60 * 60 * 24 * 31,
    formats: ["image/avif", "image/webp"],
    // Só em desenvolvimento (S3 local em localhost) ou, de propósito, para medir um build de produção
    // na máquina local (IMAGES_ALLOW_LOCAL_IP=1). Em produção real a proteção contra SSRF fica ligada.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production" || process.env.IMAGES_ALLOW_LOCAL_IP === "1",
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default config
