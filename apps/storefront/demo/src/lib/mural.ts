import "server-only"
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"
import type { Piece } from "./editorial"

/** Demonstração: o mesmo mural da loja completa, montado uma vez, na hora de gerar o site. */
export const MURAL = { g: { w: 440, h: 548 }, p: { w: 252, h: 360 } } as const
export type MuralSize = keyof typeof MURAL
export type Mural = { rows: number[]; cols: number; lines: number; version: string; blur: string }

export function muralPhotos(pieces: Piece[]) {
  const all = [...new Set([...pieces.map((p) => p.photo), ...pieces.slice(0, 2).map((p) => p.second)].filter((u): u is string => !!u))].slice(0, 24)
  return [0, 1, 2].map((r) => all.filter((_, i) => i % 3 === r))
}

const grid = (n: number) => ({ cols: Math.ceil(Math.sqrt(n)), lines: Math.ceil(n / Math.ceil(Math.sqrt(n))) })

async function compose(urls: string[], w: number, h: number, quality: number) {
  const { cols, lines } = grid(urls.length)
  const parts = await Promise.all(urls.map(async (url, i) => {
    const photo = sharp(await readFile(path.join(process.cwd(), "public", "fotos", path.basename(url)))), m = await photo.metadata()
    const s = Math.max(w / m.width, h / m.height), rw = Math.max(w, Math.round(m.width * s)), rh = Math.max(h, Math.round(m.height * s))
    const input = await photo.resize(rw, rh, { fit: "fill" }).extract({ left: Math.floor((rw - w) / 2), top: Math.floor((rh - h) * 0.3), width: w, height: h }).png({ compressionLevel: 1 }).toBuffer()
    return { input, left: (i % cols) * w, top: Math.floor(i / cols) * h }
  }))
  return sharp({ create: { width: cols * w, height: lines * h, channels: 3, background: "#dcd4c8" } }).composite(parts).webp({ quality }).toBuffer()
}

export const muralFile = (rows: string[][], size: MuralSize) => compose(rows.flat(), MURAL[size].w, MURAL[size].h, 72)

export async function getMural(rows: string[][]): Promise<Mural> {
  const urls = rows.flat()
  return {
    rows: rows.map((r) => r.length),
    ...grid(urls.length),
    version: createHash("sha1").update(urls.join("|")).digest("hex").slice(0, 12),
    blur: `data:image/webp;base64,${(await compose(urls, 12, 15, 50)).toString("base64")}`,
  }
}
