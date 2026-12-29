import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { RichText } from "@/components/rich-text"
import { getAppearance, text } from "@/lib/appearance"
import { richToPlain } from "@/lib/rich-text/types"

type Props = { params: Promise<{ pagina: string }> }

async function getPage(handle: string) {
  const a = await getAppearance()
  return { appearance: a, page: a.pages.find((p) => p.handle === handle) ?? null }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await getPage((await params).pagina)
  if (!page) return {}
  return {
    title: page.title,
    description: richToPlain(page.body).replace(/\[MODELO[^\]]*\]/, "").trim().slice(0, 160),
    alternates: { canonical: `/${page.handle}` },
    // Texto jurídico ainda em modelo não deve ser indexado
    robots: page.is_template ? { index: false, follow: true } : undefined,
  }
}

/** Páginas institucionais (sobre, contato, políticas) editadas pelo dono no painel. */
export default async function InstitutionalPage({ params }: Props) {
  const { appearance, page } = await getPage((await params).pagina)
  if (!page) notFound()
  const email = text(appearance, "contact_email")
  const whatsapp = text(appearance, "contact_whatsapp").replace(/\D/g, "")
  return (
    <article className="sf-container max-w-3xl py-10 md:py-16">
      <h1 className="sf-display mb-8 text-4xl md:text-5xl">{page.title}</h1>
      <RichText doc={page.body} className="max-w-prose space-y-4 text-lg leading-relaxed [&_h2]:mt-8 [&_h2]:text-2xl [&_h3]:mt-6 [&_h3]:text-xl" />
      {page.handle === "contato" && (
        <ul className="border-line mt-10 space-y-3 border-t pt-8">
          {email && <li>E-mail: <a href={`mailto:${email}`} className="sf-link">{email}</a></li>}
          {whatsapp.length >= 10 && (
            <li>WhatsApp: <a href={`https://wa.me/55${whatsapp.replace(/^55/, "")}`} className="sf-link" target="_blank" rel="noopener noreferrer">{text(appearance, "contact_whatsapp")}</a></li>
          )}
          {text(appearance, "contact_hours") && <li>Horário: {text(appearance, "contact_hours")}</li>}
          {!email && whatsapp.length < 10 && <li className="text-muted">Os canais de atendimento ainda não foram cadastrados.</li>}
        </ul>
      )}
    </article>
  )
}
