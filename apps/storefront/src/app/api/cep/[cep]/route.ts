import { NextResponse } from "next/server"
import { lookupCep } from "@/lib/cep"

const MONTH = 60 * 60 * 24 * 30

/** Endereço pelo CEP. Consulta feita pelo servidor: o navegador do cliente não fala com serviços de terceiros. */
export async function GET(_: Request, { params }: { params: Promise<{ cep: string }> }) {
  const { cep } = await params
  if (!/^\d{8}$/.test(cep)) return NextResponse.json({ status: "not_found" }, { status: 400 })
  const result = await lookupCep(cep, (url, init) => fetch(url, { ...init, next: { revalidate: MONTH } }))
  const status = result.status === "ok" ? 200 : result.status === "not_found" ? 404 : 503
  return NextResponse.json(result, { status })
}
