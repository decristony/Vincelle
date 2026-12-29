import type { Metadata } from "next"
import { AccountPage } from "@/components/demo/account"

export const metadata: Metadata = { title: "Minha conta" }

export default function Page() {
  return <AccountPage />
}
