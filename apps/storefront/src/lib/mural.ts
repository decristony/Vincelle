import "server-only"
import { createHash } from "node:crypto"
import { unstable_cache } from "next/cache"
import sharp from "sharp"
import { BACKEND_URL } from "./config"
import type { Piece } from "./editorial"

/**
 * Mural da capa: todas as fotos num arquivo só, montado no servidor e guardado em cache.
 * O navegador faz um pedido em vez de dezoito e não precisa montar nada.
 */
export const MURAL = { g: { w: 440, h: 548 }, p: { w: 252, h: 360 } } as const
export type MuralSize = keyof typeof MURAL
export type Mural = { rows: number[]; cols: number; lines: number; version: string; blur: string }

/** Uma foto por peça e, para fechar as três fileiras, a segunda das primeiras. Agrupadas por fileira. */
export function muralPhotos(pieces: Piece[]) {
  const all = [...new Set([...pieces.map((p) => p.photo), ...pieces.slice(0, 2).map((p) => p.second)].filter((u): u is string => !!u))].slice(0, 24)
  return [0, 1, 2].map((r) => all.filter((_, i) => i % 3 === r))
}

const allowed = () => new Set([BACKEND_URL, ...(process.env.NEXT_PUBLIC_IMAGE_HOSTS?.split(",") ?? [])].filter(Boolean).map((u) => new URL(u.trim()).origin))
const grid = (n: number) => ({ cols: Math.ceil(Math.sqrt(n)), lines: Math.ceil(n / Math.ceil(Math.sqrt(n))) })

async function compose(urls: string[], w: number, h: number, quality: number) {
  const { cols, lines } = grid(urls.length), hosts = allowed()
  const parts = await Promise.all(urls.map(async (url, i) => {
    try {
      if (!hosts.has(new URL(url).origin)) return null
      const r = await fetch(url, { cache: "no-store" })
      if (!r.ok) return null
      const photo = sharp(Buffer.from(await r.arrayBuffer())).rotate(), m = await photo.metadata()
      const s = Math.max(w / m.width, h / m.height), rw = Math.max(w, Math.round(m.width * s)), rh = Math.max(h, Math.round(m.height * s))
      // Corte puxado para cima: rosto e gola aparecem antes da barra
      const input = await photo.resize(rw, rh, { fit: "fill" }).extract({ left: Math.floor((rw - w) / 2), top: Math.floor((rh - h) * 0.3), width: w, height: h }).png({ compressionLevel: 1 }).toBuffer()
      return { input, left: (i % cols) * w, top: Math.floor(i / cols) * h }
    } catch {
      return null
    }
  }))
  const out = await sharp({ create: { width: cols * w, height: lines * h, channels: 3, background: "#dcd4c8" } }).composite(parts.filter((p) => !!p)).webp({ quality }).toBuffer()
  return out.toString("base64")
}

const cached = unstable_cache(compose, ["mural-v1"], { tags: ["products"], revalidate: 60 * 60 * 24 * 30 })

export const muralFile = async (rows: string[][], size: MuralSize) => Buffer.from(await cached(rows.flat(), MURAL[size].w, MURAL[size].h, 72), "base64")

/** O que a página precisa saber do mural, com uma miniatura borrada embutida para a capa nunca abrir vazia. */
export async function getMural(rows: string[][]): Promise<Mural> {
  const urls = rows.flat()
  return {
    rows: rows.map((r) => r.length),
    ...grid(urls.length),
    version: createHash("sha1").update(urls.join("|")).digest("hex").slice(0, 12),
    blur: `data:image/webp;base64,${await cached(urls, 12, 15, 50)}`,
  }
}
