"use client"

import { getImageProps } from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import type { Banner } from "@/lib/appearance"
import { PauseIcon, PlayIcon } from "../app/icons"

const INTERVAL = 7000

/** Uma foto por tela: o navegador baixa só a do celular ou só a do computador, nunca as duas. */
function Photo({ banner: b, first }: { banner: Banner; first: boolean }) {
  const common = { alt: b.alt, fill: true, sizes: "100vw", ...(first ? { loading: "eager" as const, fetchPriority: "high" as const } : {}) }
  const { props: wide } = getImageProps({ ...common, src: b.image.url })
  const { props: tall } = getImageProps({ ...common, src: (b.mobile_image ?? b.image).url })
  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={wide.srcSet} sizes="100vw" />
      <img {...tall} alt={b.alt} className="object-cover" style={{ ...tall.style, ...(b.focal ? { objectPosition: `${b.focal.x}% ${b.focal.y}%` } : {}) }} />
    </picture>
  )
}

/**
 * Capa: a próxima foto se abre dentro de uma gota que cresce. Alterna sozinha até a primeira
 * interação. Tocar na barra atual pausa e retoma; o botão de pausa só aparece no teclado. Quem pede menos movimento só troca quando toca.
 */
export function Stage({ banners, mark }: { banners: Banner[]; mark?: React.ReactNode }) {
  const [{ i, prev }, setAt] = useState<{ i: number; prev: number | null }>({ i: 0, prev: null })
  const [playing, setPlaying] = useState(true)
  const [hold, setHold] = useState(false)
  /** As outras fotos só entram depois que a página carregou, para não disputar com a primeira */
  const [rest, setRest] = useState(false)
  const x0 = useRef<number | null>(null)
  const n = banners.length
  const go = (k: number) => setAt((s) => ((k + n) % n === s.i ? s : { i: (k + n) % n, prev: s.i }))
  const pick = (k: number) => { setRest(true); setPlaying(false); go(k) }

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const later = () => { t = setTimeout(() => setRest(true), 1500) }
    if (document.readyState === "complete") later()
    else window.addEventListener("load", later, { once: true })
    return () => { clearTimeout(t); window.removeEventListener("load", later) }
  }, [])

  useEffect(() => {
    if (n < 2 || !playing || hold || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setInterval(() => setAt((s) => ({ i: (s.i + 1) % n, prev: s.i })), INTERVAL)
    return () => clearInterval(t)
  }, [n, playing, hold])

  return (
    <section
      className="bt-stage"
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onPointerEnter={(e) => setHold(e.pointerType === "mouse")}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      onPointerDown={(e) => { x0.current = e.pointerType === "mouse" ? null : e.clientX }}
      onPointerUp={(e) => {
        const from = x0.current
        x0.current = null
        if (from !== null && Math.abs(e.clientX - from) > 48) pick(i + (e.clientX < from ? 1 : -1))
      }}
    >
      <div className="bt-stage-photos">
        {banners.map((b, k) => (
          <div key={b.id} className="bt-stage-photo" data-state={k === i ? "on" : k === prev ? "under" : "off"} data-first={prev === null} aria-hidden={k !== i}>
            {(k === 0 || rest) && <Photo banner={b} first={k === 0} />}
          </div>
        ))}
      </div>
      {rest && <><i className="bt-rose bt-rose-a" aria-hidden="true" /><i className="bt-rose bt-rose-b" aria-hidden="true" /></>}
      <div className="bt-stage-panel sf-container">
        <div className="bt-stage-copy">
          {banners.map((b, k) => {
            const Title = k === 0 ? "h1" : "h2"
            return (
              <div key={b.id} data-on={k === i} inert={k !== i}>
                {b.title && <Title className="sf-display">{b.title.split(" ").map((w, j) => <span key={j}><span style={{ "--w": j } as React.CSSProperties}>{w}</span>{" "}</span>)}</Title>}
                {b.subtitle && <p>{b.subtitle}</p>}
                {b.link && b.button_label && <Link href={b.link} className="sf-btn bt-cta"><span>{b.button_label}</span><i className="bt-cta-chain" aria-hidden="true" /><span className="bt-cta-gem">{mark}</span></Link>}
              </div>
            )
          })}
        </div>
        {n > 1 && (
          <div className="bt-stage-nav" data-run={playing ? !hold : "off"}>
            {banners.map((b, k) => (
              <button key={b.id} type="button" aria-label={`Destaque ${k + 1} de ${n}: ${b.title ?? b.alt}`} aria-current={k === i} onClick={() => (k === i ? setPlaying((p) => !p) : pick(k))}><span>{k === i && <i key={i} style={{ animationDuration: `${INTERVAL}ms` }} />}</span></button>
            ))}
            <button type="button" className="bt-stage-pause" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pausar destaques" : "Alternar destaques sozinho"}>{playing ? <PauseIcon /> : <PlayIcon />}</button>
          </div>
        )}
      </div>
    </section>
  )
}
