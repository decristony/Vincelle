"use client"
import { useId, useState } from "react"
import { formatCep } from "@/lib/format"

/** Na loja completa o CEP preenche o endereço; aqui nada é enviado a outro serviço. */
export function CepInput({ defaultValue = "", className = "" }: { defaultValue?: string; className?: string }) {
  const id = useId()
  const [cep, setCep] = useState(formatCep(defaultValue))
  return (
    <div className={`flex flex-col gap-1 text-sm ${className}`}>
      <label htmlFor={id}>CEP</label>
      <input id={id} name="postal_code" required inputMode="numeric" maxLength={9} className="sf-field" value={cep} onChange={(e) => setCep(formatCep(e.currentTarget.value))} />
    </div>
  )
}
