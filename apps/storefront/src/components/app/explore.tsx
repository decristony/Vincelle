import Image from "next/image"
import Link from "next/link"
import type { Banner } from "@/lib/appearance"

/** Cartões de coleção (posição "home-cards" do painel): deslizam no celular, lado a lado no computador. */
export function Explore({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null
  return (
    <section className="sf-container pt-10 pb-4 md:pt-16" aria-labelledby="home-explore">
      <h2 id="home-explore" className="sf-heading mb-4 text-xl uppercase md:mb-6 md:text-2xl">Explorar coleções</h2>
      <ul className="app-rail">
        {banners.map((b) => (
          <li key={b.id}>
            <div className="sf-card-media group relative aspect-[16/9] min-[1200px]:aspect-[4/5]">
              <Image src={b.image.url} alt={b.alt} fill sizes="(min-width: 1200px) 560px, (min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" style={{ objectPosition: `${b.focal?.x ?? 50}% ${b.focal?.y ?? 50}%` }} />
              <div className="absolute inset-0 bg-gradient-to-r from-[#24305e]/80 via-[#24305e]/25 to-transparent min-[1200px]:bg-gradient-to-t" />
              <p className="absolute top-1/2 left-5 -translate-y-1/2 text-[32px] leading-[1.02] font-medium text-white min-[1200px]:top-auto min-[1200px]:bottom-5 min-[1200px]:translate-y-0">
                <span className="block">Explore</span>
                {b.link ? <Link href={b.link} className="after:absolute after:inset-0">{b.title}</Link> : b.title}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
