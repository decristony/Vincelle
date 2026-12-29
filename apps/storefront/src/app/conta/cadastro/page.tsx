import type { Metadata } from "next"
import { RegisterForm } from "@/components/account/forms"

export const metadata: Metadata = { title: "Criar conta", robots: { index: false } }

export default function RegisterPage() {
  return (
    <div className="sf-container max-w-2xl py-14">
      <h1 className="sf-display mb-8 text-4xl">Criar conta</h1>
      <RegisterForm />
    </div>
  )
}
