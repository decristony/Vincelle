import { adminBrand, brandCss, readBrand } from "../../../admin-brand"

describe("marca no painel", () => {
  it("cliente sem admin.json mantém o painel padrão", () => {
    expect(readBrand("geada")).toBeNull()
    expect(adminBrand("geada")).toEqual([])
    expect(readBrand(undefined)).toBeNull()
  })
  it("não sai da pasta de clientes", () => expect(readBrand("../clients/vincelle")).toBeNull())
  it("gera o CSS com as cores do cliente", () => {
    const css = brandCss(readBrand("vincelle")!)
    expect(css).toContain("--button-inverted:#161513")
    expect(css).not.toContain("undefined")
  })
})
