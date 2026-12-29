"use client"

import Link from "next/link"
import { useActionState } from "react"
import { CepInput } from "@/components/cep-input"
import { addAddress, login, register, updateProfile } from "@/lib/medusa/customer"

function Msg({ state }: { state: { ok?: boolean; error?: string } | null }) {
  if (state?.error) return <p role="alert" className="text-sm text-red-700">{state.error}</p>
  if (state?.ok) return <p role="status" className="text-sm">Salvo.</p>
  return null
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, null)
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? "/conta"} />
      <label className="flex flex-col gap-1 text-sm">E-mail<input name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm">Senha<input name="password" type="password" autoComplete="current-password" required className="sf-field" /></label>
      <Msg state={state} />
      <button className="sf-btn" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
      <p className="text-sm">Ainda não tem conta? <Link href="/conta/cadastro" className="sf-link">Criar conta</Link></p>
    </form>
  )
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, null)
  const f = state?.fields ?? {}
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <label className="flex flex-col gap-1 text-sm">Nome<input name="first_name" autoComplete="given-name" required defaultValue={f.first_name} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm">Sobrenome<input name="last_name" autoComplete="family-name" required defaultValue={f.last_name} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm md:col-span-2">E-mail<input name="email" type="email" autoComplete="email" required defaultValue={f.email} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm">Celular <span className="text-muted">(opcional)</span><input name="phone" type="tel" autoComplete="tel" defaultValue={f.phone} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm">Senha (mínimo 8 caracteres)<input name="password" type="password" autoComplete="new-password" minLength={8} required className="sf-field" /></label>
      <label className="flex items-start gap-2 text-sm md:col-span-2">
        <input type="checkbox" name="terms" required className="mt-1 accent-[var(--sf-primary)]" />
        <span>Li e aceito os <Link href="/termos-de-uso" className="sf-link">termos de uso</Link> e a <Link href="/politica-de-privacidade" className="sf-link">política de privacidade</Link>.</span>
      </label>
      <div className="md:col-span-2"><Msg state={state} /></div>
      <button className="sf-btn md:col-span-2" disabled={pending}>{pending ? "Criando…" : "Criar conta"}</button>
    </form>
  )
}

export function ProfileForm({ defaults }: { defaults: { first_name?: string | null; last_name?: string | null; phone?: string | null } }) {
  const [state, action, pending] = useActionState(updateProfile, null)
  return (
    <form action={action} className="grid gap-4 md:grid-cols-3 md:items-end">
      <label className="flex flex-col gap-1 text-sm">Nome<input name="first_name" defaultValue={defaults.first_name ?? ""} required className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm">Sobrenome<input name="last_name" defaultValue={defaults.last_name ?? ""} required className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm">Celular<input name="phone" type="tel" defaultValue={defaults.phone ?? ""} className="sf-field" /></label>
      <div className="flex items-center gap-4 md:col-span-3"><button className="sf-btn" disabled={pending}>Salvar dados</button><Msg state={state} /></div>
    </form>
  )
}

export function AddressAddForm() {
  const [state, action, pending] = useActionState(addAddress, null)
  // Após erro, mantém o que foi digitado; após sucesso, limpa
  const f = state?.error ? state.fields ?? {} : {}
  return (
    <form action={action} className="grid gap-3 md:grid-cols-6">
      <label className="flex flex-col gap-1 text-sm md:col-span-3">Nome<input name="first_name" required defaultValue={f.first_name} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm md:col-span-3">Sobrenome<input name="last_name" defaultValue={f.last_name} className="sf-field" /></label>
      <CepInput key={state?.ok ? "novo" : "atual"} defaultValue={f.postal_code} className="md:col-span-2" />
      <label className="flex flex-col gap-1 text-sm md:col-span-3">Rua<input name="address_1" required defaultValue={f.address_1} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm md:col-span-1">Número<input name="number" required defaultValue={f.number} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm md:col-span-3">Complemento<input name="address_2" defaultValue={f.address_2} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm md:col-span-3">Bairro<input name="district" defaultValue={f.district} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm md:col-span-5">Cidade<input name="city" required defaultValue={f.city} className="sf-field" /></label>
      <label className="flex flex-col gap-1 text-sm md:col-span-1">UF<input name="province" maxLength={2} required defaultValue={f.province} className="sf-field" /></label>
      <input type="hidden" name="phone" value="" />
      <div className="flex items-center gap-4 md:col-span-6"><button className="sf-btn sf-btn-ghost" disabled={pending}>Adicionar endereço</button><Msg state={state} /></div>
    </form>
  )
}
