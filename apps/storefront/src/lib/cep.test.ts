import assert from "node:assert/strict"
import { test } from "node:test"
import { lookupCep } from "./cep.ts"

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const via = { logradouro: "Praça da Sé", bairro: "Sé", localidade: "São Paulo", uf: "SP" }

test("CEP válido vem do ViaCEP", async () => {
  assert.deepEqual(await lookupCep("01001000", async () => json(via)), {
    status: "ok",
    address: { street: "Praça da Sé", district: "Sé", city: "São Paulo", state: "SP" },
  })
})
test("CEP inexistente não consulta o serviço reserva", async () => {
  const urls: string[] = []
  const r = await lookupCep("99999999", async (u) => (urls.push(u), json({ erro: "true" })))
  assert.equal(r.status, "not_found")
  assert.equal(urls.length, 1)
})
test("ViaCEP fora do ar: usa a BrasilAPI", async () => {
  const r = await lookupCep("70040010", async (u) => {
    if (u.includes("viacep")) throw new Error("fora do ar")
    return json({ street: "SBN Quadra 1", neighborhood: "Asa Norte", city: "Brasília", state: "DF" })
  })
  assert.equal(r.status === "ok" && r.address.city, "Brasília")
})
test("os dois fora do ar: não trava", async () => {
  assert.equal((await lookupCep("70040010", async () => json({}, 500))).status, "unavailable")
})
test("CEP malformado não sai da loja", async () => {
  const r = await lookupCep("../x", async () => assert.fail("não deveria consultar"))
  assert.equal(r.status, "not_found")
})
