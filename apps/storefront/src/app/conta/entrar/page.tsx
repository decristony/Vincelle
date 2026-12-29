import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/account/forms"
import { getCustomer } from "@/lib/medusa/customer"

export const metadata: Metadata = { title: "Entrar", robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  if (await getCustomer()) redirect("/conta")
  const next = (await searchParams).voltar
  return (
    <div className="sf-container max-w-md py-14">
      <h1 className="sf-display mb-8 text-4xl">Entrar</h1>
      <LoginForm next={next} />
    </div>
  )
}
