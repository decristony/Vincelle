/** Endereço de um CEP. Rua e bairro vêm vazios em cidades com CEP único. */
export type CepAddress = { street: string; district: string; city: string; state: string }
export type CepResult = { status: "ok"; address: CepAddress } | { status: "not_found" } | { status: "unavailable" }

type Fetch = (url: string, init?: RequestInit) => Promise<Response>

const TIMEOUT_MS = 4000
const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 200) : "")

/**
 * Consulta o ViaCEP; se ele estiver fora do ar, tenta a BrasilAPI. A BrasilAPI não é a principal
 * porque pode devolver um endereço qualquer para CEP inexistente.
 */
export async function lookupCep(cep: string, get: Fetch = fetch): Promise<CepResult> {
  if (!/^\d{8}$/.test(cep)) return { status: "not_found" }
  const call = (url: string) => get(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  try {
    const r = await call(`https://viacep.com.br/ws/${cep}/json/`)
    if (r.ok) {
      const d = (await r.json()) as Record<string, unknown>
      if (d.erro) return { status: "not_found" }
      if (str(d.localidade)) {
        return { status: "ok", address: { street: str(d.logradouro), district: str(d.bairro), city: str(d.localidade), state: str(d.uf) } }
      }
    }
  } catch {
    // Segue para o serviço reserva
  }
  try {
    const r = await call(`https://brasilapi.com.br/api/cep/v1/${cep}`)
    if (r.status === 404) return { status: "not_found" }
    if (r.ok) {
      const d = (await r.json()) as Record<string, unknown>
      if (str(d.city)) {
        return { status: "ok", address: { street: str(d.street), district: str(d.neighborhood), city: str(d.city), state: str(d.state) } }
      }
    }
  } catch {
    // Os dois fora do ar: o cliente preenche à mão
  }
  return { status: "unavailable" }
}
