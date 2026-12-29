// Visita a loja e todas as fotos dela, para a primeira cliente não esperar a conversão.
// uso: node aquecer.mjs [endereço]   (padrão http://localhost:8020)
const base = new URL(process.argv[2] ?? "http://localhost:8020").origin
const pages = new Set(["/", "/busca"]), done = new Set(), images = new Set(["/api/mural?t=g", "/api/mural?t=p"])
const text = async (p) => { const r = await fetch(base + p); return r.ok ? (await r.text()).replaceAll("&amp;", "&") : "" }
const all = async (list, n, fn) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()) })) }
const visit = async (p) => {
  if (done.has(p)) return
  done.add(p)
  const html = await text(p)
  for (const m of html.matchAll(/href="(\/(?:produto|categoria|colecao)\/[^"?#]+)"/g)) pages.add(m[1])
  for (const m of html.matchAll(/\/_next\/image\?url=[^"\s\\]+?&w=(\d+)&q=\d+/g)) if (+m[1] <= 1920) images.add(m[0])
  for (const m of html.matchAll(/\/api\/mural\?t=[gp]&v=\w+/g)) images.add(m[0])
}
await all(pages, 2, visit)
await all(pages, 3, visit)
let bad = 0
const start = Date.now()
await all(images, 4, async (u) => { const r = await fetch(base + u, { headers: { accept: "image/avif,image/webp,*/*" } }); await r.arrayBuffer(); if (!r.ok) bad++ })
console.log(`${done.size} páginas e ${images.size} imagens prontas em ${Math.round((Date.now() - start) / 1000)} s, ${bad} com erro`)
