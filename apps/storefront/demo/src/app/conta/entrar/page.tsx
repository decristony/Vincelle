import type { Metadata } from "next"
import { LoginPage } from "@/components/demo/account"

export const metadata: Metadata = { title: "Entrar" }

export default function Page() {
  return <LoginPage />
}
