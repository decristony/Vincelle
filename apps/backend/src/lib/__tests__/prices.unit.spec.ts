import { adjustPrice, parsePrice } from "../../admin/lib/prices"

describe("preços rápidos", () => {
  it.each([["1.234,50", 1234.5], ["1234.5", 1234.5], ["R$ 99", 99], ["1.200", 1200], ["219,9", 219.9]])("lê %s", (s, n) => expect(parsePrice(s)).toBe(n))
  it.each(["", "abc", "0", "-5", "10,999", "1,2,3"])("recusa %s", (s) => expect(parsePrice(s)).toBeNull())
  it("aplica percentual e final", () => {
    expect(adjustPrice(289, -10, "none")).toBe(260.1)
    expect(adjustPrice(289, -10, "90")).toBe(259.9)
    expect(adjustPrice(289, 10, "00")).toBe(318)
  })
  it("nunca chega a zero", () => {
    expect(adjustPrice(0.5, -99, "none")).toBe(0.01)
    expect(adjustPrice(1, -90, "00")).toBe(1)
    expect(adjustPrice(1, -90, "90")).toBe(0.9)
  })
})
