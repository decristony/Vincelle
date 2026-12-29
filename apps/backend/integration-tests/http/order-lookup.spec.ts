import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { bootstrapStore, createAdmin, createVariantProduct, placeOrder } from "../helpers"

jest.setTimeout(300 * 1000)

type Headers = { headers: Record<string, string> }
type HttpError = { response: { status: number; data: Record<string, unknown> } }
const fail = (e: HttpError) => e.response

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    it("acompanhamento por número + e-mail, sem expor dados pessoais", async () => {
      const ctx = await bootstrapStore(getContainer())
      const admin = await createAdmin(api, getContainer())
      const pk: Headers = { headers: { "x-publishable-api-key": ctx.publishableKey } }
      const { variants } = await createVariantProduct(api, admin, {
        salesChannelId: ctx.salesChannelId, stockLocationId: ctx.stockLocationId, shippingProfileId: ctx.shippingProfileId,
        skuPrefix: "LKP", stock: 5, price: 80,
      })
      const order = await placeOrder(api, ctx, pk, [{ variant_id: variants[0].id, quantity: 1 }], "Compradora@Teste.local")

      // Exige chave publicável
      expect((await api.post("/store/order-lookup", { number: order.display_id, email: "compradora@teste.local" }).catch(fail)).status).toBe(400)

      // E-mail sem diferenciar maiúsculas; número aceita "#12"
      const { data } = await api.post("/store/order-lookup", { number: `#${order.display_id}`, email: " COMPRADORA@teste.local " }, pk)
      expect(data.order).toMatchObject({ display_id: order.display_id, total: 80, tracking: [] })
      expect(data.order.items).toHaveLength(1)
      // Nada de identificadores, e-mail, endereço completo ou pagamento
      expect(data.order.id).toBeUndefined()
      expect(data.order.email).toBeUndefined()
      expect(data.order.shipping_address).toEqual({ city: "São Paulo", province: "SP" })
      expect(JSON.stringify(data)).not.toMatch(/Rua das Flores|11999999999|pp_system/)

      // E-mail errado e número inexistente: mesma resposta (não confirma que o pedido existe)
      const wrong = await api.post("/store/order-lookup", { number: order.display_id, email: "outra@teste.local" }, pk).catch(fail)
      const missing = await api.post("/store/order-lookup", { number: 999999, email: "compradora@teste.local" }, pk).catch(fail)
      expect(wrong.status).toBe(404)
      expect(missing.status).toBe(404)
      expect(wrong.data.message).toBe(missing.data.message)

      // Entrada inválida
      expect((await api.post("/store/order-lookup", { number: "abc", email: "x" }, pk).catch(fail)).status).toBe(400)
    })
  },
})
