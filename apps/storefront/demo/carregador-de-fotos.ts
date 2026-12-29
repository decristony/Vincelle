/** Fotos prontas em várias larguras (demo/gerar.mjs): /fotos/01_1600.webp e /fotos/01_1600-640.webp. */
export default function loader({ src, width }: { src: string; width: number }) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""
  const full = Number(src.match(/_(\d+)\.webp$/)?.[1] ?? 0)
  return base + (width < full ? src.replace(/\.webp$/, `-${width}.webp`) : src)
}
