"use client"

import { useActionState } from "react"
import { CepInput } from "@/components/cep-input"
import { chooseShipping, choosePayment, placeOrder, saveAddress, type FormState } from "@/lib/medusa/checkout"

function FormError({ state }: { state: FormState }) {
  return state?.error ? <p role="alert" className="rounded-field border border-red-300 bg-red-50 p-3 text-sm text-red-800">{state.error}</p> : null
}

function Field({ label, name, value, autoComplete, type = "text", required = true, className = "", inputMode, maxLength }: {
  label: string; name: string; value?: string; autoComplete?: string; type?: string; required?: boolean; className?: string
  inputMode?: "numeric" | "tel" | "email"; maxLength?: number
}) {
  return (
    <label className={`flex flex-col gap-1 text-sm ${className}`}>
      <span>{label}{!required && <span className="text-muted"> (opcional)</span>}</span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        className="sf-field"
        defaultValue={value}
      />
    </label>
  )
}

export type AddressDefaults = Partial<Record<"email" | "first_name" | "last_name" | "phone" | "postal_code" | "address_1" | "number" | "address_2" | "district" | "city" | "province", string>>

export function AddressForm({ defaults }: { defaults: AddressDefaults }) {
  const [state, action, pending] = useActionState(saveAddress, null)
  const v = { ...defaults, ...(state?.fields ?? {}) }
  return (
    <form action={action} className="grid gap-4 md:grid-cols-6" noValidate>
      <FormError state={state} />
      <Field label="E-mail" name="email" type="email" inputMode="email" autoComplete="email" value={v.email} className="md:col-span-6" />
      <Field label="Nome" name="first_name" autoComplete="given-name" value={v.first_name} className="md:col-span-3" />
      <Field label="Sobrenome" name="last_name" autoComplete="family-name" value={v.last_name} className="md:col-span-3" />
      <Field label="Celular com DDD" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={v.phone} className="md:col-span-3" />
      <CepInput defaultValue={v.postal_code} className="md:col-span-3" />
      <Field label="Rua" name="address_1" autoComplete="address-line1" value={v.address_1} className="md:col-span-4" />
      <Field label="Número" name="number" value={v.number} className="md:col-span-2" />
      <Field label="Complemento" name="address_2" autoComplete="address-line2" value={v.address_2} required={false} className="md:col-span-3" />
      <Field label="Bairro" name="district" value={v.district} required={false} className="md:col-span-3" />
      <Field label="Cidade" name="city" autoComplete="address-level2" value={v.city} className="md:col-span-4" />
      <Field label="UF" name="province" autoComplete="address-level1" maxLength={2} value={v.province} className="md:col-span-2" />
      <button type="submit" className="sf-btn md:col-span-6" disabled={pending}>{pending ? "Salvando…" : "Continuar para entrega"}</button>
    </form>
  )
}

export function ShippingForm({ options, selected }: { options: { id: string; name: string; price: string }[]; selected?: string }) {
  const [state, action, pending] = useActionState(chooseShipping, null)
  if (!options.length) return <p className="text-muted">Nenhuma forma de entrega disponível para este endereço.</p>
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormError state={state} />
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Forma de entrega</legend>
        {options.map((o, i) => (
          <label key={o.id} className="border-line rounded-field flex cursor-pointer items-center justify-between gap-4 border p-4 has-[:checked]:border-[var(--sf-primary)]">
            <span className="flex items-center gap-3">
              <input type="radio" name="option_id" value={o.id} defaultChecked={selected ? selected === o.id : i === 0} className="accent-[var(--sf-primary)]" />
              {o.name}
            </span>
            <span className="font-semibold">{o.price}</span>
          </label>
        ))}
      </fieldset>
      <button type="submit" className="sf-btn" disabled={pending}>{pending ? "Salvando…" : "Continuar para pagamento"}</button>
    </form>
  )
}

export function PaymentForm({ providers, selected }: { providers: { id: string; name: string; note?: string }[]; selected?: string }) {
  const [state, action, pending] = useActionState(choosePayment, null)
  if (!providers.length) return <p className="text-muted">Nenhuma forma de pagamento configurada nesta loja.</p>
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormError state={state} />
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Forma de pagamento</legend>
        {providers.map((p, i) => (
          <label key={p.id} className="border-line rounded-field flex cursor-pointer items-start gap-3 border p-4 has-[:checked]:border-[var(--sf-primary)]">
            <input type="radio" name="provider_id" value={p.id} defaultChecked={selected ? selected === p.id : i === 0} className="mt-1 accent-[var(--sf-primary)]" />
            <span>
              <span className="block">{p.name}</span>
              {p.note && <span className="text-muted block text-sm">{p.note}</span>}
            </span>
          </label>
        ))}
      </fieldset>
      <button type="submit" className="sf-btn" disabled={pending}>{pending ? "Salvando…" : "Revisar pedido"}</button>
    </form>
  )
}

export function PlaceOrderButton() {
  const [state, action, pending] = useActionState(placeOrder, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormError state={state} />
      <button type="submit" className="sf-btn" disabled={pending}>{pending ? "Finalizando…" : "Finalizar pedido"}</button>
    </form>
  )
}
