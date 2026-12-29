import { expect, test, type Page } from "@playwright/test"
import { randomBytes } from "node:crypto"

/** Escolhe a primeira combinação disponível de variante e adiciona ao carrinho. */
async function addFirstAvailable(page: Page) {
  const groups = page.locator("main fieldset")
  const n = await groups.count()
  for (let i = 0; i < n; i++) {
    const ok = groups.nth(i).locator("button:not(:has(.sr-only))").first()
    await ok.click()
  }
  const add = page.getByRole("button", { name: /^Adicionar (ao carrinho|à sacola)$/ })
  await expect(add).toBeEnabled()
  await add.click()
  // Tema com sacola em gaveta confirma no título dela; os outros, em texto
  await expect(page.getByRole("status").filter({ hasText: "Adicionado ao carrinho" }).or(page.getByRole("heading", { name: "Está na sua sacola" }))).toBeVisible()
}

async function openFirstProduct(page: Page) {
  await page.goto("/busca")
  const first = page.locator("main a[href^='/produto/']").first()
  await expect(first).toBeVisible()
  await first.click()
  await expect(page).toHaveURL(/\/produto\//)
}

test("navegação: home, categoria, produto com SEO básico @mobile", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveTitle(/.+/)
  await expect(page.locator("main a[href^='/produto/']").first()).toBeVisible()
  // Link para pular ao conteúdo (acessibilidade)
  await page.keyboard.press("Tab")
  await expect(page.getByRole("link", { name: /ir para o conteúdo/i })).toBeFocused()

  await openFirstProduct(page)
  await expect(page.locator("h1")).toHaveCount(1)
  await expect(page.locator('script[type="application/ld+json"]')).not.toHaveCount(0)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/produto\//)
})

test("produto inexistente responde 404", async ({ page }) => {
  const r = await page.goto("/produto/nao-existe-e2e")
  expect(r?.status()).toBe(404)
  await expect(page.getByText("Página não encontrada")).toBeVisible()
})

test("compra de teste: carrinho, cupom inválido, checkout até o pedido e acompanhamento", async ({ page }) => {
  await openFirstProduct(page)
  await addFirstAvailable(page)

  await page.goto("/carrinho")
  await expect(page.getByRole("heading", { name: /^(Carrinho|Sacola)$/ })).toBeVisible()
  await page.getByLabel("Cupom de desconto").fill("NAO-EXISTE-E2E")
  await page.getByRole("button", { name: "Aplicar" }).click()
  await expect(page.locator("main").getByRole("alert")).toContainText("Cupom inválido")

  await page.getByRole("link", { name: "Finalizar compra" }).click()
  await expect(page).toHaveURL(/\/checkout/)
  // Não deixa pular etapas
  await page.goto("/checkout?etapa=revisao")
  await expect(page.getByLabel("CEP")).toBeVisible()

  const email = `e2e-${randomBytes(4).toString("hex")}@loja.localhost`
  await page.getByLabel("E-mail").fill(email)
  await page.getByLabel("Nome", { exact: true }).fill("Teste")
  await page.getByLabel("Sobrenome").fill("E2E")
  await page.getByLabel("Celular com DDD").fill("11988887777")
  await page.getByLabel("CEP").fill("01001000")
  await expect(page.getByLabel("CEP")).toHaveValue("01001-000")
  // O CEP preenche o restante; o cliente só informa o número
  await expect(page.getByLabel("Rua")).toHaveValue("Praça da Sé")
  await expect(page.getByLabel("Bairro")).toHaveValue("Sé")
  await expect(page.getByLabel("Cidade")).toHaveValue("São Paulo")
  await expect(page.getByLabel("UF")).toHaveValue("SP")
  await expect(page.getByLabel("Número")).toBeFocused()
  await page.getByLabel("Número").fill("1")
  await page.getByRole("button", { name: "Continuar para entrega" }).click()

  await expect(page).toHaveURL(/etapa=entrega/)
  await page.getByRole("button", { name: "Continuar para pagamento" }).click()
  await expect(page).toHaveURL(/etapa=pagamento/)
  await expect(page.getByText(/nenhuma cobrança real/i)).toBeVisible()
  await page.getByRole("button", { name: "Revisar pedido" }).click()
  await expect(page).toHaveURL(/etapa=revisao/)
  await page.getByRole("button", { name: "Finalizar pedido" }).click()

  await expect(page).toHaveURL(/\/pedido\/confirmado\//)
  await expect(page.getByRole("heading", { name: "Pedido recebido" })).toBeVisible()
  const number = (await page.getByText(/^Pedido #\d+$/).textContent())!.replace(/\D/g, "")
  // Carrinho foi esvaziado
  await expect(page.getByRole("link", { name: /(Carrinho, 0 itens|Sacola, 0 peças)/ })).toBeVisible()

  await page.goto("/pedido")
  await page.getByLabel("Número do pedido").fill(number)
  await page.getByLabel("E-mail usado na compra").fill("outra-pessoa@loja.localhost")
  await page.getByRole("button", { name: "Acompanhar" }).click()
  await expect(page.locator("main").getByRole("alert")).toContainText("Pedido não encontrado")
  await expect(page.getByLabel("Número do pedido")).toHaveValue(number)
  await page.getByLabel("E-mail usado na compra").fill(email.toUpperCase())
  await page.getByRole("button", { name: "Acompanhar" }).click()
  await expect(page.getByText(`Pedido #${number}`)).toBeVisible()
})

test("conta: cadastro, sair, senha errada, entrar e endereço", async ({ page }) => {
  // Credenciais geradas na hora, só para este teste
  const email = `conta-${randomBytes(4).toString("hex")}@loja.localhost`
  const password = randomBytes(12).toString("base64url")

  await page.goto("/conta")
  await expect(page).toHaveURL(/\/conta\/entrar/)
  await page.getByRole("link", { name: "Criar conta" }).click()
  await page.getByLabel("Nome", { exact: true }).fill("Cliente")
  await page.getByLabel("Sobrenome").fill("E2E")
  await page.getByLabel("E-mail").fill(email)
  await page.getByLabel(/^Senha/).fill(password)
  // Sem aceitar os termos o navegador não envia o formulário
  await page.getByRole("button", { name: "Criar conta" }).click()
  await expect(page).toHaveURL(/\/conta\/cadastro/)
  expect(await page.getByRole("checkbox").evaluate((el) => (el as HTMLInputElement).validity.valid)).toBe(false)
  await page.getByRole("checkbox").check()
  await page.getByRole("button", { name: "Criar conta" }).click()
  await expect(page).toHaveURL(/\/conta$/)
  await expect(page.getByRole("heading", { name: "Olá, Cliente" })).toBeVisible()

  await page.getByRole("button", { name: "Sair" }).click()
  await expect(page).toHaveURL(/\/$/)

  await page.goto("/conta/entrar")
  await page.getByLabel("E-mail").fill(email)
  await page.getByLabel("Senha").fill(password + "x")
  await page.getByRole("button", { name: "Entrar" }).click()
  await expect(page.locator("main").getByRole("alert")).toContainText("E-mail ou senha incorretos")
  await page.getByLabel("Senha").fill(password)
  await page.getByRole("button", { name: "Entrar" }).click()
  await expect(page.getByRole("heading", { name: "Olá, Cliente" })).toBeVisible()
  await expect(page.getByText("Você ainda não fez pedidos.")).toBeVisible()

  const addr = page.locator("section[aria-labelledby='enderecos']")
  await addr.getByLabel("Nome", { exact: true }).fill("Cliente")
  await addr.getByLabel("CEP").fill("01001-000")
  await expect(addr.getByLabel("Rua")).toHaveValue("Praça da Sé")
  await addr.getByLabel("Rua").fill("Rua Teste")
  await addr.getByLabel("Número").fill("10")
  await addr.getByLabel("Cidade").fill("São Paulo")
  await addr.getByLabel("UF").fill("SP")
  await addr.getByRole("button", { name: "Adicionar endereço" }).click()
  await expect(addr.getByText("Rua Teste, 10")).toBeVisible()
})

test("favoritos: coração guarda o produto neste navegador @mobile", async ({ page }) => {
  await page.goto("/busca")
  await expect(page.locator("main a[href^='/produto/']").first()).toBeVisible()
  const heart = page.getByRole("button", { name: /^Favoritar / }).first()
  test.skip(!(await heart.count()), "O tema em uso não tem favoritos")
  const title = (await heart.getAttribute("aria-label"))!.replace("Favoritar ", "")
  await heart.click()
  await expect(heart).toHaveAttribute("aria-pressed", "true")
  await page.goto("/favoritos")
  await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible()
  await page.getByRole("button", { name: `Favoritar ${title}`, exact: true }).click()
  await expect(page.getByText(/Toque no coração de um(a peça| produto)/)).toBeVisible()
})
