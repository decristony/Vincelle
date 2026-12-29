import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Summary } from "@/components/cart/summary"
import { AddressForm, PaymentForm, PlaceOrderButton, ShippingForm, type AddressDefaults } from "@/components/checkout/forms"
import { formatMoney } from "@/lib/format"
import { retrieveCart } from "@/lib/medusa/cart"
import { listPaymentProviders, listShippingOptions } from "@/lib/medusa/checkout"
import { getCustomer } from "@/lib/medusa/customer"

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } }

const STEPS = [
  { key: "endereco", label: "Endereço" },
  { key: "entrega", label: "Entrega" },
  { key: "pagamento", label: "Pagamento" },
  { key: "revisao", label: "Revisão" },
] as const
type Step = (typeof STEPS)[number]["key"]

/** Nome legível das formas de pagamento. O provedor de sistema do Medusa é só para teste. */
const PROVIDERS: Record<string, { name: string; note?: string }> = {
  pp_system_default: { name: "Pagamento de teste", note: "Ambiente de homologação: nenhuma cobrança real é feita. Os meios reais (Pix, cartão, boleto) entram na integração de pagamentos." },
}

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ etapa?: string }> }) {
  const cart = await retrieveCart()
  if (!cart?.items?.length) redirect("/carrinho")
  const customer = await getCustomer()
  const requested = (await searchParams).etapa as Step | undefined

  const hasAddress = !!cart.email && !!cart.shipping_address?.address_1
  const hasShipping = !!cart.shipping_methods?.length
  const session = cart.payment_collection?.payment_sessions?.[0]
  // Não deixa pular etapas
  const maxStep: Step = !hasAddress ? "endereco" : !hasShipping ? "entrega" : !session ? "pagamento" : "revisao"
  const order = STEPS.map((s) => s.key)
  const step: Step = requested && order.indexOf(requested) <= order.indexOf(maxStep) ? requested : maxStep

  const a = cart.shipping_address
  const [street, number] = (a?.address_1 ?? "").split(/,\s*(?=[^,]*$)/)
  const [complement, district] = (a?.address_2 ?? "").split(" — ")
  const defaults: AddressDefaults = {
    email: cart.email ?? customer?.email ?? "",
    first_name: a?.first_name ?? customer?.first_name ?? "",
    last_name: a?.last_name ?? customer?.last_name ?? "",
    phone: a?.phone ?? customer?.phone ?? "",
    postal_code: a?.postal_code ?? "",
    address_1: street ?? "",
    number: number ?? "",
    address_2: complement ?? "",
    district: district ?? "",
    city: a?.city ?? "",
    province: a?.province ?? "",
  }

  let body: React.ReactNode = null
  if (step === "endereco") body = <AddressForm defaults={defaults} />
  if (step === "entrega") {
    const options = await listShippingOptions()
    body = (
      <ShippingForm
        selected={cart.shipping_methods?.[0]?.shipping_option_id ?? undefined}
        options={options.map((o) => ({ id: o.id, name: o.name, price: Number(o.amount) ? formatMoney(o.amount, cart.currency_code) : "Grátis" }))}
      />
    )
  }
  if (step === "pagamento") {
    const providers = await listPaymentProviders(cart.region_id ?? "")
    body = (
      <PaymentForm
        selected={session?.provider_id}
        providers={providers.map((p) => ({ id: p.id, ...(PROVIDERS[p.id] ?? { name: p.id }) }))}
      />
    )
  }
  if (step === "revisao") {
    body = (
      <div className="flex flex-col gap-6">
        <dl className="grid gap-4 text-sm md:grid-cols-3">
          <div><dt className="text-muted">Entregar para</dt><dd>{a?.first_name} {a?.last_name}<br />{a?.address_1}{a?.address_2 ? ` — ${a.address_2}` : ""}<br />{a?.city}/{a?.province} — {a?.postal_code}</dd></div>
          <div><dt className="text-muted">Entrega</dt><dd>{cart.shipping_methods?.[0]?.name}</dd></div>
          <div><dt className="text-muted">Pagamento</dt><dd>{PROVIDERS[session?.provider_id ?? ""]?.name ?? session?.provider_id}</dd></div>
        </dl>
        <p className="text-muted text-sm">
          Ao finalizar, você concorda com os <Link href="/termos-de-uso" className="sf-link">termos de uso</Link> e a{" "}
          <Link href="/politica-de-privacidade" className="sf-link">política de privacidade</Link>. Você pode desistir da compra em até 7 dias após o recebimento (<Link href="/trocas-e-devolucoes" className="sf-link">trocas e devoluções</Link>).
        </p>
        <PlaceOrderButton />
      </div>
    )
  }

  return (
    <div className="sf-container py-10">
      <h1 className="sf-display mb-6 text-4xl">Finalizar compra</h1>
      <nav aria-label="Etapas da compra" className="mb-8">
        <ol className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {STEPS.map((s, i) => {
            const reachable = order.indexOf(s.key) <= order.indexOf(maxStep)
            const current = s.key === step
            const label = `${i + 1}. ${s.label}`
            return (
              <li key={s.key}>
                {current ? <span aria-current="step" className="font-semibold underline underline-offset-4">{label}</span>
                  : reachable ? <Link href={`/checkout?etapa=${s.key}`} className="hover:underline">{label}</Link>
                  : <span className="text-muted">{label}</span>}
              </li>
            )
          })}
        </ol>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <section aria-label={STEPS.find((s) => s.key === step)?.label}>{body}</section>
        <aside className="bg-surface sf-card flex h-fit flex-col gap-4 p-6" aria-label="Resumo do pedido">
          <ul className="flex flex-col gap-2 text-sm">
            {(cart.items ?? []).map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>{i.quantity}× {i.product_title} <span className="text-muted">{i.variant_title}</span></span>
                <span className="whitespace-nowrap">{formatMoney(i.total, cart.currency_code)}</span>
              </li>
            ))}
          </ul>
          <Summary cart={cart} />
        </aside>
      </div>
    </div>
  )
}
