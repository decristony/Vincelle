"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Price } from "../product/price"
import { PauseIcon, PlayIcon } from "./icons"

export type Slide = {
  id: string
  image: string
  alt: string
  title: string
  subtitle: string
  link: string
  button: string
  /** Palavra gigante ao fundo (categoria do produto) */
  word: string
  thumb: string
  product: { title: string; amount: number; original: number; currency: string } | null
}

const INTERVAL = 6000
const TONES = 4

/**
 * Vitrine: um produto por vez, escolhido nas miniaturas ou deslizando o dedo.
 * Alterna sozinha até a primeira interação; parada para quem pede menos movimento.
 */
export function Showcase({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hover, setHover] = useState(false)
  const startX = useRef<number | null>(null)
  const n = slides.length

  useEffect(() => {
    if (n < 2 || !playing || hover || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setInterval(() => setI((x) => (x + 1) % n), INTERVAL)
    return () => clearInterval(t)
  }, [n, playing, hover])

  const pick = (k: number) => {
    setPlaying(false)
    setI((k + n) % n)
  }

  return (
    <section
      className="app-hero"
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onPointerEnter={(e) => setHover(e.pointerType === "mouse")}
      onPointerLeave={() => setHover(false)}
      onPointerDown={(e) => { startX.current = e.pointerType === "mouse" ? null : e.clientX }}
      onPointerUp={(e) => {
        if (startX.current === null) return
        const dx = e.clientX - startX.current
        startX.current = null
        if (Math.abs(dx) > 48) pick(i + (dx < 0 ? 1 : -1))
      }}
      style={{ touchAction: "pan-y" }}
    >
      {slides.map((s, k) => <div key={s.id} className="app-tone" data-tone={k % TONES} data-on={k === i} />)}
      {slides.map((s, k) => {
        const on = k === i
        const Title = k === 0 ? "h1" : "h2"
        return (
          <div key={s.id} className="app-slide" data-on={on} inert={!on}>
            <span className="app-word" aria-hidden="true">{s.word}</span>
            <div className="app-figure">
              <Image src={s.image} alt={s.alt} fill priority={k === 0} fetchPriority={k === 0 ? "high" : "low"} sizes="(min-width: 768px) 88vh, 150vw" />
            </div>
            <div className="app-copy sf-container relative z-10 flex h-full flex-col items-center pt-[72px] pb-[92px] text-center md:items-start md:justify-center md:pt-[88px] md:pb-[60px] md:text-left">
              <Title className="sf-display max-w-[11ch] text-[clamp(36px,11vw,52px)] uppercase md:max-w-[8ch] md:text-[clamp(44px,5vw,80px)]">{s.title}</Title>
              {s.subtitle && <p className="mt-5 hidden max-w-[28ch] text-lg md:block">{s.subtitle}</p>}
              <Link href={s.link} className="sf-btn mt-auto w-full max-w-[300px] md:mt-8 md:w-auto">{s.button}</Link>
            </div>
            {s.product && (
              <Link href={s.link} className="app-glass absolute right-8 bottom-[120px] z-10 hidden w-56 flex-col gap-1 rounded-[22px] p-5 transition-transform hover:-translate-y-1 lg:flex min-[1300px]:right-[calc((100vw-1240px)/2+2rem)]">
                <span className="text-muted">{s.product.title}</span>
                <Price amount={s.product.amount} original={s.product.original} currency={s.product.currency} size="lg" />
              </Link>
            )}
          </div>
        )
      })}
      {n > 1 && (
        <div className="absolute inset-x-0 bottom-[160px] z-20 flex items-center justify-center gap-4 md:bottom-7">
          {slides.map((s, k) => (
            <button key={s.id} type="button" className="app-thumb" aria-pressed={k === i} aria-label={`Ver ${s.product?.title ?? s.title}`} onClick={() => pick(k)}>
              <Image src={s.thumb} alt="" fill sizes="60px" className="object-cover" />
            </button>
          ))}
          <span className="absolute right-3 md:static">
            <button type="button" className="app-icon app-glass" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pausar destaques" : "Alternar destaques sozinho"}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
          </span>
        </div>
      )}
    </section>
  )
}
