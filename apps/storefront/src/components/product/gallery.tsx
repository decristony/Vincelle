"use client"

import Image from "next/image"
import { useState } from "react"

/** Galeria: foto grande + miniaturas (teclado e toque). */
export function Gallery({ images, title, portrait }: { images: { id: string; url: string }[]; title: string; portrait: boolean }) {
  const [i, setI] = useState(0)
  if (!images.length) return <div className="sf-card-media bg-surface text-muted grid aspect-square place-items-center">Sem foto</div>
  const ratio = portrait ? "aspect-[4/5]" : "aspect-square"
  return (
    <div className="flex flex-col gap-3">
      <div className={`sf-card-media sf-gallery-main relative ${ratio}`}>
        <Image src={images[i].url} alt={`${title} — foto ${i + 1} de ${images.length}`} fill priority sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" />
      </div>
      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Fotos do produto">
          {images.map((img, k) => (
            <li key={img.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setI(k)}
                aria-label={`Ver foto ${k + 1}`}
                aria-current={k === i}
                className={`sf-card-media relative block h-20 w-20 ${k === i ? "ring-primary ring-2 ring-offset-2" : "opacity-80 hover:opacity-100"}`}
              >
                <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
