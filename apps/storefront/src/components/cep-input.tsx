"use client"

import { useId, useRef, useState } from "react"
import type { CepResult } from "@/lib/cep"
import { formatCep } from "@/lib/format"

const FIELDS = { address_1: "street", district: "district", city: "city", province: "state" } as const
type Status = "idle" | "loading" | CepResult["status"]

const MESSAGE: Record<Status, string> = {
  idle: "",
  loading: "Buscando endereço…",
  ok: "Endereço preenchido. Confira e informe o número.",
  not_found: "CEP não encontrado. Confira os números ou preencha o endereço.",
  unavailable: "Não foi possível buscar o CEP agora. Preencha o endereço.",
}

/**
 * Campo de CEP que preenche rua, bairro, cidade e UF do mesmo formulário (pelos nomes dos campos).
 * Nunca bloqueia: se a busca falhar, o cliente preenche à mão. O que ele digitar durante a busca é mantido.
 */
export function CepInput({ defaultValue = "", className = "" }: { defaultValue?: string; className?: string }) {
  const id = useId()
  const [cep, setCep] = useState(formatCep(defaultValue))
  const [status, setStatus] = useState<Status>("idle")
  const last = useRef(defaultValue.replace(/\D/g, ""))

  async function change(input: HTMLInputElement) {
    const value = formatCep(input.value)
    const digits = value.replace(/\D/g, "")
    setCep(value)
    if (digits === last.current) return
    last.current = digits
    if (digits.length !== 8) return setStatus("idle")

    const form = input.form
    const field = (name: string) => form?.elements.namedItem(name) as HTMLInputElement | null
    const before = Object.fromEntries(Object.keys(FIELDS).map((n) => [n, field(n)?.value]))
    setStatus("loading")
    let result: CepResult
    try {
      result = (await (await fetch(`/api/cep/${digits}`)).json()) as CepResult
    } catch {
      result = { status: "unavailable" }
    }
    // O CEP mudou enquanto buscava: esta resposta não vale mais
    if (last.current !== digits) return
    setStatus(result.status)
    if (result.status !== "ok") return
    for (const [name, key] of Object.entries(FIELDS)) {
      const el = field(name)
      if (el && el.value === before[name]) el.value = result.address[key]
    }
    // Só leva o foco se o cliente ainda estiver no CEP
    if (document.activeElement === input) field(result.address.street ? "number" : "address_1")?.focus()
  }

  return (
    <div className={`flex flex-col gap-1 text-sm ${className}`}>
      <label htmlFor={id}>CEP</label>
      <input
        id={id}
        aria-describedby={`${id}-status`}
        name="postal_code"
        required
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={9}
        className="sf-field"
        value={cep}
        onChange={(e) => void change(e.currentTarget)}
      />
      <span id={`${id}-status`} role="status" className={`text-xs ${status === "not_found" || status === "unavailable" ? "text-red-800" : "text-muted"}`}>
        {MESSAGE[status]}
      </span>
    </div>
  )
}
