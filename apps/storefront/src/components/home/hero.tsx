"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"
import type { Banner } from "@/lib/appearance"

/**
 * Banner principal (do painel). Vários banners: alternam a cada 7 s, com controles
 * e pausa ao passar o mouse/focar; sem animação para quem pede menos movimento.
 */
export function Hero({ banners, variant, fallbackTitle }: { banners: Banner[]; variant: "full-bleed" | "split"; fallbackTitle: string }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = banners.length

  useEffect(() => {
    if (n < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setInterval(() => setI((x) => (x + 1) % n), 7000)
    return () => clearInterval(t)
  }, [n, paused])

  if (!n) {
    return (
      <section className="sf-container py-14 md:py-24">
        <h1 className="sf-display max-w-4xl text-5xl md:text-7xl">{fallbackTitle}</h1>
      </section>
    )
  }

  const b = banners[i]
  const pos = `${b.focal?.x ?? 50}% ${b.focal?.y ?? 50}%`
  const picture = (cls: string, sizes: string) => (
    <>
      <Image src={b.image.url} alt={b.alt} fill priority sizes={sizes} className={`${cls} ${b.mobile_image ? "hidden md:block" : ""}`} style={{ objectPosition: pos }} />
      {b.mobile_image && <Image src={b.mobile_image.url} alt={b.alt} fill priority sizes="100vw" className={`${cls} md:hidden`} />}
    </>
  )
  const copy = (b.title || b.subtitle || b.button_label) && (
    <div className="flex flex-col items-start gap-4">
      {b.title && (i === 0 ? <h1 className="sf-display text-4xl md:text-6xl lg:text-7xl">{b.title}</h1> : <p className="sf-display text-4xl md:text-6xl lg:text-7xl">{b.title}</p>)}
      {b.subtitle && <p className="max-w-md text-lg">{b.subtitle}</p>}
      {b.link && b.button_label && <Link href={b.link} className="sf-btn">{b.button_label}</Link>}
    </div>
  )
  const overlayLink = b.link && !b.button_label ? <Link href={b.link} aria-label={b.title || b.alt} className="absolute inset-0 z-10" /> : null

  const controls = n > 1 && (
    <div className="absolute right-4 bottom-4 z-20 flex items-center gap-2">
      <button type="button" className="bg-bg/85 text-fg rounded-full px-3 py-1.5 text-sm" onClick={() => setPaused((p) => !p)}>
        {paused ? "Continuar" : "Pausar"}
      </button>
      {banners.map((x, k) => (
        <button
          key={x.id}
          type="button"
          onClick={() => setI(k)}
          className={`h-2.5 w-2.5 rounded-full border border-white ${k === i ? "bg-white" : "bg-white/30"}`}
          aria-label={`Banner ${k + 1} de ${n}`}
          aria-current={k === i}
        />
      ))}
    </div>
  )

  if (variant === "split") {
    return (
      <section className="sf-container py-6 md:py-10" aria-roledescription="carrossel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)}>
        <div className="grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
          <div className="sf-card-media relative aspect-[4/5] md:aspect-[5/6]">
            {picture("object-cover", "(min-width: 768px) 55vw, 100vw")}
            {overlayLink}
            {controls}
          </div>
          <div className="md:py-10">{copy || <p className="sf-display text-4xl md:text-6xl">{fallbackTitle}</p>}</div>
        </div>
      </section>
    )
  }

  return (
    <section className="relative" aria-roledescription="carrossel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)}>
      <div className="relative aspect-[9/11] w-full md:aspect-[1920/720]">
        {picture("object-cover", "100vw")}
        {copy && (
          <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/55 via-black/10 to-transparent text-white">
            <div className="sf-container pb-12 md:pb-16">{copy}</div>
          </div>
        )}
        {overlayLink}
        {controls}
      </div>
    </section>
  )
}
