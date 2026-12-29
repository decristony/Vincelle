"use client"

import { useEffect } from "react"

declare global { interface Window { edMotion?: boolean } }

/** Avisa cada bloco [data-in] quando ele entra na tela; o movimento em si está no CSS do tema. */
export function Motion() {
  useEffect(() => {
    window.edMotion = true
    if (!document.documentElement.dataset.motion) return
    const watch = new IntersectionObserver((list) => {
      for (const e of list) {
        // Quem já passou para cima (volta de página, link direto) aparece sem esperar
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue
        ;(e.target as HTMLElement).dataset.seen = "1"
        watch.unobserve(e.target)
      }
    }, { rootMargin: "0px 0px -12% 0px" })
    const scan = () => document.querySelectorAll("[data-in]:not([data-seen])").forEach((e) => watch.observe(e))
    let frame = 0
    const added = new MutationObserver(() => { frame ||= requestAnimationFrame(() => { frame = 0; scan() }) })
    scan()
    const root = document.getElementById("conteudo")
    if (root) added.observe(root, { childList: true, subtree: true })
    return () => { watch.disconnect(); added.disconnect(); cancelAnimationFrame(frame) }
  }, [])
  return null
}
