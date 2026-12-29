import Image from "next/image"
import Link from "next/link"
import type { Banner } from "@/lib/appearance"

/** Faixa promocional do meio da home (do painel). */
export function MiddleBanner({ banner }: { banner?: Banner }) {
  if (!banner) return null
  const pos = `${banner.focal?.x ?? 50}% ${banner.focal?.y ?? 50}%`
  const inner = (
    <div className="sf-card-media relative aspect-[9/7] md:aspect-[1920/480]">
      <Image src={banner.image.url} alt={banner.alt} fill sizes="100vw" className={`object-cover ${banner.mobile_image ? "hidden md:block" : ""}`} style={{ objectPosition: pos }} />
      {banner.mobile_image && <Image src={banner.mobile_image.url} alt={banner.alt} fill sizes="100vw" className="object-cover md:hidden" />}
      {(banner.title || banner.button_label) && (
        <div className="absolute inset-0 flex flex-col items-start justify-end gap-3 bg-gradient-to-r from-black/50 to-transparent p-6 text-white md:justify-center md:p-12">
          {banner.title && <p className="sf-display max-w-lg text-3xl md:text-5xl">{banner.title}</p>}
          {banner.button_label && <span className="sf-btn">{banner.button_label}</span>}
        </div>
      )}
    </div>
  )
  return (
    <section className="sf-container py-10">
      {banner.link ? <Link href={banner.link} aria-label={banner.title || banner.alt}>{inner}</Link> : inner}
    </section>
  )
}
