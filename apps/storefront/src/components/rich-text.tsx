import Link from "next/link"
import type { ReactNode } from "react"
import { safeHref, type RichNode } from "@/lib/rich-text/types"

/** Mostra o texto formatado do painel. Só os elementos permitidos; nenhum HTML vindo de fora. */
export function RichText({ doc, className }: { doc: RichNode | null | undefined; className?: string }) {
  if (!doc) return null
  return <div className={className}>{render(doc, "r")}</div>
}

function render(n: RichNode, key: string): ReactNode {
  const kids = (n.content ?? []).map((c, i) => render(c, `${key}.${i}`))
  switch (n.type) {
    case "doc":
      return <>{kids}</>
    case "paragraph":
      return <p key={key}>{kids}</p>
    case "heading":
      return n.attrs?.level === 3 ? <h3 key={key} className="sf-heading">{kids}</h3> : <h2 key={key} className="sf-heading">{kids}</h2>
    case "bulletList":
      return <ul key={key} className="list-disc pl-6">{kids}</ul>
    case "orderedList":
      return <ol key={key} className="list-decimal pl-6">{kids}</ol>
    case "listItem":
      return <li key={key}>{kids}</li>
    case "hardBreak":
      return <br key={key} />
    case "text": {
      let el: ReactNode = n.text ?? ""
      for (const m of n.marks ?? []) {
        if (m.type === "bold") el = <strong>{el}</strong>
        else if (m.type === "italic") el = <em>{el}</em>
        else if (m.type === "link") {
          const href = safeHref(m.attrs?.href)
          if (href) {
            el = href.startsWith("/") ? (
              <Link href={href} className="sf-link">{el}</Link>
            ) : (
              <a href={href} className="sf-link" rel="noopener noreferrer" target={/^https?:/.test(href) ? "_blank" : undefined}>{el}</a>
            )
          }
        }
      }
      return <span key={key}>{el}</span>
    }
    default:
      return null
  }
}
