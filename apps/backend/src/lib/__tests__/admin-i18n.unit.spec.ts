import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { en } from "../../admin/i18n/en"
import { FIELDS } from "../../modules/product-import/core"

const root = path.resolve(__dirname, "../../admin")
const sources = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((f) => /\.tsx?$/.test(f) && !f.startsWith("i18n"))
  .map((f) => readFileSync(path.join(root, f), "utf8"))
const markers = (s: string) => [...new Set(s.match(/\{\d\}/g) ?? [])].sort()

describe("traduções do painel", () => {
  it("todo texto passado a t() tem versão em inglês", () => {
    const keys = sources.flatMap((s) => [...s.matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string))
    expect(keys.length).toBeGreaterThan(200)
    expect([...new Set(keys)].filter((k) => k && !(k in en))).toEqual([])
  })

  it("rótulos de menus, modos, status e campos da planilha têm versão em inglês", () => {
    const labels = sources.flatMap((s) => [...s.matchAll(/\b(?:label|help): "([^"]+)"/g)].map((m) => m[1]))
    expect([...labels, ...FIELDS.map((f) => f.label)].filter((k) => !(k in en))).toEqual([])
  })

  it("marcadores {0} são os mesmos nos dois idiomas", () => {
    expect(Object.entries(en).filter(([pt, e]) => markers(pt).join() !== markers(e).join())).toEqual([])
  })
})
