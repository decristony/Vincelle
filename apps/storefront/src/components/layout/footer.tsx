import Link from "next/link"
import type { ReactNode } from "react"
import { rich, text, type Appearance } from "@/lib/appearance"
import { RichText } from "../rich-text"

/** Rodapé: textos e contato vêm do painel; páginas institucionais também. */
export function Footer({ appearance, storeName, logo, sign }: { appearance: Appearance; storeName: string; logo?: ReactNode; sign?: ReactNode }) {
  const email = text(appearance, "contact_email")
  const whatsapp = text(appearance, "contact_whatsapp").replace(/\D/g, "")
  const instagram = text(appearance, "instagram")
  const company = text(appearance, "company_info")
  return (
    <footer className="border-line mt-auto border-t">
      <div className="sf-container grid gap-10 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm">
          {logo ? <p className="bt-logo mb-4"><span className="sr-only">{storeName}</span>{logo}</p> : <p className="sf-display mb-3 text-xl">{storeName}</p>}
          <RichText doc={rich(appearance, "footer_about")} className="text-muted space-y-2 text-sm" />
        </div>
        <nav aria-label="Institucional">
          <p className="sf-heading mb-3">A loja</p>
          <ul className="space-y-2 text-sm">
            {appearance.pages.map((p) => (
              <li key={p.handle}><Link href={`/${p.handle}`} className="hover:underline">{p.title}</Link></li>
            ))}
            <li><Link href="/pedido" className="hover:underline">Acompanhar pedido</Link></li>
          </ul>
        </nav>
        <div>
          <p className="sf-heading mb-3">Atendimento</p>
          <ul className="text-muted space-y-2 text-sm">
            {email && <li><a href={`mailto:${email}`} className="hover:underline">{email}</a></li>}
            {whatsapp.length >= 10 && (
              <li><a href={`https://wa.me/55${whatsapp.replace(/^55/, "")}`} className="hover:underline" rel="noopener noreferrer" target="_blank">WhatsApp</a></li>
            )}
            {text(appearance, "contact_hours") && <li>{text(appearance, "contact_hours")}</li>}
            {/^https:\/\//.test(instagram) && (
              <li><a href={instagram} className="hover:underline" rel="noopener noreferrer" target="_blank">Instagram</a></li>
            )}
          </ul>
        </div>
      </div>
      {sign}
      <div className="border-line border-t">
        <p className="sf-container text-muted py-4 text-xs">
          © {new Date().getFullYear()} {storeName}{company ? `. ${company}` : ""}
        </p>
      </div>
    </footer>
  )
}
