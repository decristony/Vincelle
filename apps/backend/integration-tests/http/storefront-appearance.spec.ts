import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import fs from "node:fs"
import path from "node:path"
import { STOREFRONT_SETTINGS_MODULE } from "../../src/modules/storefront-settings"
import type StorefrontSettingsModuleService from "../../src/modules/storefront-settings/service"
import { syncTheme } from "../../src/scripts/theme-sync"
import { bootstrapStore, createAdmin } from "../helpers"

jest.setTimeout(240 * 1000)

type Headers = { headers: Record<string, string> }
type HttpError = { response: { status: number; data: Record<string, unknown> } }
const fail = (e: HttpError) => e.response
const fixture = (n: string) => fs.readFileSync(path.resolve(__dirname, "../../src/modules/product-import/__tests__/fixtures", n))

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let admin: Headers
    let pk: Headers

    beforeAll(async () => {
      const ctx = await bootstrapStore(getContainer())
      admin = await createAdmin(api, getContainer())
      pk = { headers: { "x-publishable-api-key": ctx.publishableKey } }
    })

    // O executor limpa o banco entre os testes: o tema é sincronizado de novo em cada um
    beforeEach(async () => {
      await syncTheme(getContainer(), "demo-aurora")
    })

    async function uploadBanner(name: string, type: string) {
      const form = new FormData()
      form.append("file", new Blob([new Uint8Array(fixture(name))], { type }), name)
      return api.post("/admin/storefront/banner-image", form, admin)
    }

    it("sem tema sincronizado: avisa como configurar; com tema: loja recebe os padrões", async () => {
      const sf = getContainer().resolve<StorefrontSettingsModuleService>(STOREFRONT_SETTINGS_MODULE)
      const rows = await sf.listStorefrontSettings({ key: "manifest" })
      await sf.deleteStorefrontSettings(rows.map((r) => r.id))
      const before = await api.get("/admin/storefront/appearance", admin).catch(fail)
      expect(before.status).toBe(404)
      expect(String(before.data.message)).toMatch(/theme:sync/)

      await syncTheme(getContainer(), "demo-aurora")
      const { data } = await api.get("/admin/storefront/appearance", admin)
      expect(data.manifest.theme).toBe("aurora")
      expect(data.version).toBe(0)

      const store = await api.get("/store/storefront/appearance", pk)
      expect(store.data.appearance).toMatchObject({ theme: "aurora", preview: false, colors: { primary: "#1f3a5f" } })
      expect(store.data.appearance.pages.find((p: { handle: string }) => p.handle === "termos-de-uso").is_template).toBe(true)
    })

    it("exige admin para editar e chave publicável para ler", async () => {
      expect((await api.get("/admin/storefront/appearance").catch(fail)).status).toBe(401)
      expect((await api.post("/admin/storefront/appearance", {}).catch(fail)).status).toBe(401)
      expect((await api.get("/store/storefront/appearance").catch(fail)).status).toBe(400)
    })

    it("banner: só imagem de verdade; rascunho não vai ao ar antes de publicar; prévia; publicar; histórico; voltar versão", async () => {
      const fake = await (async () => {
        const form = new FormData()
        form.append("file", new Blob([new TextEncoder().encode("<svg onload=alert(1)>")], { type: "image/png" }), "x.png")
        return api.post("/admin/storefront/banner-image", form, admin).catch(fail)
      })()
      expect(fake.status).toBe(400)

      const up = await uploadBanner("foto.png", "image/png")
      expect(up.data.image).toMatchObject({ url: expect.stringMatching(/banners\//), width: expect.any(Number) })

      // Contraste ruim e imagem de outro site → erros por campo, nada salvo
      const bad = await api
        .post(
          "/admin/storefront/appearance",
          {
            colors: { primary: "#9fd3ff" },
            banners: [{ id: "ban-x", slot: "home-hero", image: { url: "https://outro.com/a.png", width: 1, height: 1 }, alt: "x" }],
          },
          admin
        )
        .catch(fail)
      expect(bad.status).toBe(400)
      expect((bad.data.errors as { path: string }[]).map((e) => e.path)).toEqual(
        expect.arrayContaining(["colors.primary", "banners.0.image"])
      )

      const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Bem-vindo!", marks: [{ type: "bold" }] }] }] }
      const saved = await api.post(
        "/admin/storefront/appearance",
        {
          colors: { primary: "#7a1f3d" },
          texts: { announcement: "Frete grátis acima de R$ 199", home_intro: doc },
          banners: [{ id: "ban-1", slot: "home-hero", image: up.data.image, alt: "Coleção de verão", title: "Verão", link: "/colecoes/verao" }],
          pages: { "termos-de-uso": { title: "Termos de uso", body: doc } },
        },
        admin
      )
      expect(saved.data.has_unpublished_changes).toBe(true)

      // A loja continua com a versão publicada (padrão)
      let store = await api.get("/store/storefront/appearance", pk)
      expect(store.data.appearance.colors.primary).toBe("#1f3a5f")
      expect(store.data.appearance.banners["home-hero"]).toEqual([])

      // Prévia: token do admin mostra o rascunho; token falso não
      const { data: tk } = await api.post("/admin/storefront/appearance/preview-token", {}, admin)
      const prev = await api.get("/store/storefront/appearance", { headers: { ...pk.headers, "x-storefront-preview": tk.token } })
      expect(prev.data.appearance).toMatchObject({ preview: true, colors: { primary: "#7a1f3d" } })
      const forged = await api.get("/store/storefront/appearance", { headers: { ...pk.headers, "x-storefront-preview": "abc.def" } })
      expect(forged.data.appearance.preview).toBe(false)

      // Publica
      const pub = await api.post("/admin/storefront/appearance/publish", {}, admin)
      expect(pub.data).toMatchObject({ version: 1, has_unpublished_changes: false })
      expect(pub.data.history[0]).toMatchObject({ version: 1 })
      store = await api.get("/store/storefront/appearance", pk)
      expect(store.data.appearance).toMatchObject({
        version: 1,
        colors: { primary: "#7a1f3d" },
        on_colors: { primary: "#ffffff" },
        texts: { announcement: "Frete grátis acima de R$ 199", home_intro: doc },
      })
      expect(store.data.appearance.banners["home-hero"][0]).toMatchObject({ alt: "Coleção de verão", title: "Verão" })
      expect(store.data.appearance.pages.find((p: { handle: string }) => p.handle === "termos-de-uso").is_template).toBe(false)

      // Nova mudança publicada (v2), depois volta para a v1 e descarta
      await api.post("/admin/storefront/appearance", { colors: { primary: "#123456" } }, admin)
      await api.post("/admin/storefront/appearance/publish", {}, admin)
      const restored = await api.post("/admin/storefront/appearance/restore", { version: 1 }, admin)
      expect(restored.data).toMatchObject({ version: 2, has_unpublished_changes: true, draft: { colors: { primary: "#7a1f3d" } } })
      const discarded = await api.post("/admin/storefront/appearance/discard", {}, admin)
      expect(discarded.data).toMatchObject({ has_unpublished_changes: false, draft: { colors: { primary: "#123456" } } })
      expect((await api.post("/admin/storefront/appearance/restore", { version: 99 }, admin).catch(fail)).status).toBe(404)
    })
  },
})
