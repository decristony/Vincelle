/// <reference types="jest" />
import fs from "node:fs"
import path from "node:path"
import {
  contrast,
  normalizeHex,
  onColor,
  parseManifest,
  resolveAppearance,
  richToPlain,
  sanitizeRich,
  validateAppearance,
  type Appearance,
} from "../core"
import { createPreviewToken, verifyPreviewToken } from "../preview"

const manifest = parseManifest({
  theme: "aurora",
  name: "Teste",
  colors: [
    { key: "primary", label: "Cor principal", default: "#1f3a5f", against: "#ffffff", min_contrast: 4.5 },
    { key: "header_bg", label: "Fundo do topo", default: "#ffffff" },
  ],
  banners: [{ slot: "hero", label: "Principal", width: 1920, height: 720, max: 2, fields: ["title"] }],
  texts: [
    { key: "announcement", label: "Aviso", type: "line", max: 20, default: "" },
    { key: "intro", label: "Intro", type: "rich", default: "Olá.\n\nSegundo parágrafo." },
  ],
  pages: [{ handle: "trocas", label: "Trocas", title: "Trocas", legal: true, default: "Modelo" }],
})
const own = (u: string) => u.startsWith("https://cdn.loja.test/")
const img = { url: "https://cdn.loja.test/banners/a.png", width: 1920, height: 720 }
const banner = (o: Record<string, unknown> = {}) => ({ id: "ban-1", slot: "hero", image: img, alt: "Promoção", active: true, ...o })

describe("cores", () => {
  it("normaliza e calcula contraste/cor do texto", () => {
    expect(normalizeHex("ABC")).toBe("#aabbcc")
    expect(normalizeHex("red")).toBeNull()
    expect(contrast("#000000", "#ffffff")).toBe(21)
    expect(onColor("#1f3a5f")).toBe("#ffffff")
    expect(onColor("#ffe066")).toBe("#111111")
  })
})

describe("texto formatado (sem HTML)", () => {
  it("descarta nós/atributos desconhecidos e links perigosos", () => {
    const r = sanitizeRich({
      type: "doc",
      content: [
        { type: "paragraph", attrs: { style: "x" }, content: [
          { type: "text", text: "oi ", marks: [{ type: "bold" }, { type: "textStyle", attrs: { color: "red" } }] },
          { type: "text", text: "clique", marks: [{ type: "link", attrs: { href: "javascript:alert(1)", onclick: "x" } }] },
          { type: "text", text: " site", marks: [{ type: "link", attrs: { href: "https://exemplo.com" } }] },
        ] },
        { type: "htmlBlock", content: [{ type: "text", text: "<script>" }] },
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "T" }] },
      ],
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.doc).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [
          { type: "text", text: "oi ", marks: [{ type: "bold" }] },
          { type: "text", text: "clique" },
          { type: "text", text: " site", marks: [{ type: "link", attrs: { href: "https://exemplo.com/" } }] },
        ] },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "T" }] },
      ],
    })
    expect(richToPlain(r.doc)).toBe("oi clique site\nT")
  })

  it("recusa documento que não é doc ou grande demais", () => {
    expect(sanitizeRich({ type: "paragraph" }).ok).toBe(false)
    expect(sanitizeRich("<b>oi</b>").ok).toBe(false)
    const big = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x".repeat(30) }] }] }
    expect(sanitizeRich(big, 10).ok).toBe(false)
  })
})

describe("manifesto do tema", () => {
  it("recusa chaves repetidas e referência de contraste inexistente", () => {
    expect(() => parseManifest({ theme: "a", name: "x", colors: [
      { key: "p", label: "P", default: "#000000" },
      { key: "p", label: "P2", default: "#000000" },
    ] })).toThrow(/repetido/)
    expect(() => parseManifest({ theme: "a", name: "x", colors: [{ key: "p", label: "P", default: "#000", against: "nada" }] })).toThrow(/inexistente/)
  })

  it.each(["_template", "demo-aurora", "demo-terra"])("theme.json do cliente %s é válido e os padrões passam no contraste", (c) => {
    const file = path.resolve(__dirname, "../../../../../../clients", c, "theme.json")
    const m = parseManifest(JSON.parse(fs.readFileSync(file, "utf8")))
    expect(validateAppearance(m, {}).ok).toBe(true)
    expect(m.pages.filter((p) => p.legal).every((p) => /MODELO/.test(p.default))).toBe(true)
  })
})

describe("validação do que o dono edita", () => {
  it("aceita escolhas válidas e descarta campos que o tema não permite", () => {
    const r = validateAppearance(
      manifest,
      {
        colors: { primary: "#0B5", header_bg: "#ffffff", hacker: "#000000" },
        texts: { announcement: "  Frete   grátis ", outro: "x" },
        banners: [banner({ title: "Oferta", subtitle: "não permitido", link: "/categoria/camisetas" })],
        pages: { trocas: { title: "Trocas e devoluções" } },
      } as Appearance,
      { ownImage: own }
    )
    expect(r.ok).toBe(false) // #00bb55 tem pouco contraste com branco
    if (r.ok) return
    expect(r.errors).toEqual([expect.objectContaining({ path: "colors.primary", message: expect.stringMatching(/Pouco contraste/) })])

    const ok = validateAppearance(
      manifest,
      {
        colors: { primary: "#0a5c36", hacker: "#000000" },
        texts: { announcement: "  Frete   grátis ", outro: "x" },
        banners: [banner({ title: "Oferta", subtitle: "não permitido", link: "/categoria/camisetas" })],
      } as Appearance,
      { ownImage: own }
    )
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.value.colors).toEqual({ primary: "#0a5c36" })
    expect(ok.value.texts).toEqual({ announcement: "Frete grátis" })
    expect(ok.value.banners?.[0]).toMatchObject({ title: "Oferta", subtitle: null, link: "/categoria/camisetas" })
  })

  it("aponta erros por campo: imagem de fora, alt, link, datas, limite de banners e tamanho do texto", () => {
    const r = validateAppearance(
      manifest,
      {
        texts: { announcement: "x".repeat(30) },
        banners: [
          banner({ image: { url: "https://outro-site.com/a.png", width: 1, height: 1 } }),
          banner({ id: "ban-2", alt: "", link: "javascript:alert(1)" }),
          banner({ id: "ban-3", starts_at: "2026-12-10T00:00:00Z", ends_at: "2026-12-01T00:00:00Z" }),
          banner({ id: "ban-4" }),
        ],
      } as Appearance,
      { ownImage: own }
    )
    expect(r.ok).toBe(false)
    if (r.ok) return
    const paths = r.errors.map((e) => e.path)
    expect(paths).toEqual(
      expect.arrayContaining(["texts.announcement", "banners.0.image", "banners.1.alt", "banners.1.link", "banners.2.ends_at", "banners"])
    )
  })
})

describe("aparência resolvida para a loja", () => {
  it("aplica padrões, cor do texto e agenda dos banners", () => {
    const now = new Date("2026-12-14T12:00:00Z")
    const r = resolveAppearance(
      manifest,
      {
        banners: [
          banner({ id: "no-ar" }),
          banner({ id: "futuro", starts_at: "2026-12-20T00:00:00.000Z" }),
          banner({ id: "acabou", ends_at: "2026-12-14T11:00:00.000Z" }),
          banner({ id: "pausado", active: false }),
        ] as Appearance["banners"],
      },
      now
    )
    expect(r.colors).toEqual({ primary: "#1f3a5f", header_bg: "#ffffff" })
    expect(r.on_colors).toEqual({ primary: "#ffffff", header_bg: "#111111" })
    expect(r.banners.hero.map((b) => b.id)).toEqual(["no-ar"])
    expect(richToPlain(r.texts.intro as never)).toBe("Olá.\nSegundo parágrafo.")
    expect(r.pages[0]).toMatchObject({ handle: "trocas", title: "Trocas", is_template: true })
  })
})

describe("token de prévia", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "segredo-de-teste-unitario"
  })
  it("vale por 30 minutos e não aceita alteração", () => {
    const { token } = createPreviewToken(1_000_000)
    expect(verifyPreviewToken(token, 1_000_000 + 60_000)).toBe(true)
    expect(verifyPreviewToken(token, 1_000_000 + 31 * 60_000)).toBe(false)
    const [body, sig] = token.split(".")
    const forged = Buffer.from(JSON.stringify({ exp: 9e15 })).toString("base64url")
    expect(verifyPreviewToken(`${forged}.${sig}`, 1_000_000)).toBe(false)
    expect(verifyPreviewToken(`${body}.x${sig.slice(1)}`, 1_000_000)).toBe(false)
    expect(verifyPreviewToken(undefined)).toBe(false)
  })
})
