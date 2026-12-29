import { defineConfig, devices } from "@playwright/test"

/**
 * E2E da loja. Roda contra uma loja já no ar (E2E_BASE_URL, padrão http://localhost:8000)
 * ligada a um backend de desenvolvimento/teste com catálogo publicado.
 * Cria pedidos e clientes de teste: nunca aponte para a loja de produção.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:8000"
if (/^https:\/\/(?!localhost)/.test(baseURL) && !process.env.E2E_ALLOW_REMOTE) {
  throw new Error("E2E cria pedidos de teste. Para rodar fora de localhost defina E2E_ALLOW_REMOTE=1 (só em homologação).")
}

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    locale: "pt-BR",
    // Usa o Chrome instalado na máquina (sem baixar navegadores)
    channel: process.env.E2E_CHANNEL ?? "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.E2E_CHANNEL ?? "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: process.env.E2E_CHANNEL ?? "chrome" }, grep: /@mobile/ },
  ],
  outputDir: "./test-results",
})
