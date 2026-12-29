import Link from "next/link"
import type { ReactNode } from "react"
import { getTheme } from "@/themes"

export function Notice({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  const { Mark } = getTheme("vincelle")
  return (
    <div className="sf-container max-w-2xl py-20 text-center">
      {Mark && <Mark className="bt-mark" facetas />}
      <h1 className="sf-display mb-4 text-4xl">{title}</h1>
      <p className="text-muted mb-8">{text}</p>
      {children}
      <Link href="/busca" className="sf-btn">Ver peças</Link>
    </div>
  )
}
