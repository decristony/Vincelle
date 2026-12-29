"use client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"
import { AddressAddForm, LoginForm, ProfileForm } from "@/components/account/forms"
import { OrderView } from "@/components/order-view"
import { EMAIL, myOrders, useAccount, type Account } from "@/lib/demo/account"
import { formatMoney } from "@/lib/format"
import { deleteAddress, logout } from "@/lib/medusa/customer"

const STEP: Record<string, string> = { not_fulfilled: "Preparando", shipped: "Enviado", delivered: "Entregue" }

/** Sem entrar, vai para a tela de entrada, como na loja completa. */
function Private({ children }: { children: (a: Account) => ReactNode }) {
  const account = useAccount()
  const router = useRouter()
  useEffect(() => { if (account && !account.in) router.replace("/conta/entrar") }, [account, router])
  return account?.in ? children(account) : <div className="min-h-[60vh]" />
}

export function LoginPage() {
  const account = useAccount()
  const router = useRouter()
  useEffect(() => { if (account?.in) router.replace("/conta") }, [account, router])
  return (
    <div className="sf-container max-w-md py-14">
      <h1 className="sf-display mb-8 text-4xl">Entrar</h1>
      <LoginForm />
    </div>
  )
}

export function AccountPage() {
  return (
    <Private>
      {(a) => (
        <div className="sf-container py-12">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="sf-display text-4xl">Olá, {a.first_name}</h1>
              <p className="text-muted">{EMAIL}</p>
            </div>
            <form action={logout}><button className="sf-link text-sm">Sair</button></form>
          </div>
          <section className="mb-12" aria-labelledby="pedidos">
            <h2 id="pedidos" className="sf-heading mb-4 text-2xl">Pedidos</h2>
            <ul className="border-line divide-line divide-y border-y">
              {myOrders().map((o) => (
                <li key={o.id}>
                  <Link href={`/pedido/confirmado/${o.id}`} className="flex flex-wrap justify-between gap-2 py-4 hover:underline">
                    <span>Pedido #{o.display_id}, {new Date(o.created_at).toLocaleDateString("pt-BR")}</span>
                    <span className="text-muted">{STEP[o.fulfillment_status]}</span>
                    <span className="font-semibold">{formatMoney(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="mb-12" aria-labelledby="dados">
            <h2 id="dados" className="sf-heading mb-4 text-2xl">Dados pessoais</h2>
            <ProfileForm defaults={a} />
          </section>
          <section aria-labelledby="enderecos">
            <h2 id="enderecos" className="sf-heading mb-4 text-2xl">Endereços</h2>
            <ul className="mb-6 grid gap-3 md:grid-cols-2">
              {a.addresses.map((x) => (
                <li key={x.id} className="bg-surface sf-card flex justify-between gap-4 p-4 text-sm">
                  <span>{x.first_name} {x.last_name}<br />{x.address_1}{x.address_2 ? `, ${x.address_2}` : ""}<br />{x.city}/{x.province}, {x.postal_code}</span>
                  <form action={deleteAddress.bind(null, x.id)}><button className="text-muted underline">Remover</button></form>
                </li>
              ))}
            </ul>
            <p className="text-muted mb-4 text-sm">Demonstração: use dados inventados. O que você escrever fica só neste navegador e some ao sair.</p>
            <AddressAddForm />
          </section>
        </div>
      )}
    </Private>
  )
}

export function OrderPage({ id }: { id: string }) {
  return (
    <Private>
      {() => {
        const order = myOrders().find((o) => o.id === id)
        return (
          <div className="sf-container max-w-3xl py-12">
            <h1 className="sf-display mb-8 text-4xl">Seu pedido</h1>
            <div>{order ? <OrderView order={order} /> : <p>Este pedido não é da sua conta.</p>}</div>
            <Link href="/conta" className="sf-btn sf-btn-ghost mt-10">Voltar para a conta</Link>
          </div>
        )
      }}
    </Private>
  )
}
