"use client"

import Image from "next/image"
import { useEffect, useRef, useState, ViewTransition } from "react"

export const GALLERY_SHOW = "sf:foto"

/** Galeria: arrasta no celular, miniaturas no computador, toque abre a foto inteira para aproximar. */
export function SwipeGallery({ images, title, name }: { images: { id: string; url: string }[]; title: string; name: string }) {
  const rail = useRef<HTMLUListElement>(null)
  const zoom = useRef<HTMLDialogElement>(null)
  const [i, setI] = useState(0)
  const [big, setBig] = useState(false)

  const show = (k: number) => {
    const el = rail.current
    if (!el) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollTo({ left: k * el.clientWidth, behavior: still ? "auto" : "smooth" })
  }
  // A escolha do banho leva à foto dele
  useEffect(() => {
    const on = (e: Event) => {
      const k = images.findIndex((x) => x.url === (e as CustomEvent<string>).detail)
      if (k >= 0) show(k)
    }
    window.addEventListener(GALLERY_SHOW, on)
    return () => window.removeEventListener(GALLERY_SHOW, on)
  }, [images])

  if (!images.length) return <div className="sf-card-media bg-surface text-muted grid aspect-[4/5] place-items-center">Sem foto</div>
  return (
    <div className="bt-gallery">
      <ViewTransition name={name} share="bt-morph" default="none">
        <div className="bt-gallery-main">
          <ul ref={rail} tabIndex={0} aria-label={`Fotos de ${title}`} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
            {images.map((img, k) => (
              <li key={img.id}>
                <button type="button" tabIndex={k === i ? 0 : -1} aria-label={`Aproximar foto ${k + 1} de ${images.length}`} onClick={() => { setBig(false); zoom.current?.showModal() }}>
                  <Image src={img.url} alt={`${title}, foto ${k + 1} de ${images.length}`} fill priority={k === 0} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
          {images.length > 1 && <span className="bt-gallery-at" aria-hidden="true">{images.map((x, k) => <i key={x.id} data-on={k === i} />)}</span>}
        </div>
      </ViewTransition>
      {images.length > 1 && (
        <ul className="bt-thumbs" aria-label="Miniaturas">
          {images.map((img, k) => (
            <li key={img.id}>
              <button type="button" onClick={() => show(k)} aria-label={`Ver foto ${k + 1}`} aria-current={k === i}><Image src={img.url} alt="" fill sizes="80px" className="object-cover" /></button>
            </li>
          ))}
        </ul>
      )}
      <dialog ref={zoom} className="bt-zoom" aria-label={`Foto de ${title} aproximada`}>
        <button type="button" className="bt-zoom-close sf-btn" onClick={() => zoom.current?.close()}>Fechar</button>
        <button type="button" className="bt-zoom-photo" data-big={big} aria-label={big ? "Afastar" : "Aproximar mais"} onClick={() => setBig((b) => !b)}>
          {/* A foto já está otimizada; aqui ela precisa do tamanho real para aproximar */}
          <Image src={images[i]?.url ?? images[0].url} alt="" width={1200} height={1500} sizes="1200px" />
        </button>
      </dialog>
    </div>
  )
}
