import Image from "next/image"
import Link from "next/link"
import type { Banner } from "@/lib/appearance"
import { SearchIcon } from "../app/icons"
import { Hello } from "./hello"

/** Categorias em círculo com foto (posição "home-categories" do painel). */
export function Circles({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null
  return (
    <section className="sf-container bt-circles" aria-labelledby="encontre">
      <div className="bt-hello">
        <p><Hello />,</p>
        <h2 id="encontre" className="sf-display">Encontre a sua peça</h2>
        <Link href="/busca" className="bt-search bt-glass"><SearchIcon />Buscar anel, colar, brinco</Link>
      </div>
      <nav aria-label="Comprar por tipo de peça"><ul>
        {banners.map((b) => (
          <li key={b.id}>
            <Link href={b.link || "/busca"}>
              <span><Image src={b.image.url} alt="" fill sizes="(min-width: 768px) 200px, 92px" className="object-cover" /></span>
              {b.title}
            </Link>
          </li>
        ))}
      </ul></nav>
    </section>
  )
}

/** Faixa larga com foto que continua até o texto: oferta e presente. */
export function Band({ banner, kind }: { banner?: Banner; kind: "offer" | "gift" }) {
  if (!banner) return null
  return (
    <section className="sf-container bt-band-wrap" aria-label={banner.title || banner.alt}>
      <div className="bt-band" data-kind={kind}>
        <div className="bt-band-photo">
          <Image src={banner.image.url} alt={banner.alt} fill sizes="(min-width: 1440px) 1360px, 100vw" className={`object-cover ${banner.mobile_image ? "max-md:hidden" : ""}`} />
          {banner.mobile_image && <Image src={banner.mobile_image.url} alt={banner.alt} fill sizes="100vw" className="object-cover md:hidden" />}
        </div>
        <div className="bt-band-copy bt-glass">
          {banner.title && <h2 className="sf-display">{banner.title}</h2>}
          {banner.subtitle && <p>{banner.subtitle}</p>}
          {banner.link && banner.button_label && <Link href={banner.link} className="sf-btn">{banner.button_label}</Link>}
        </div>
      </div>
    </section>
  )
}
