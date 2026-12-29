/** Conversa entre o botão de compra e a gaveta da sacola, que vivem em partes diferentes da página. */
export const BAG_OPEN = "sf:sacola"
export type BagOpen = { added?: boolean; from?: HTMLElement | null }

export const openBag = (detail: BagOpen = {}) => window.dispatchEvent(new CustomEvent<BagOpen>(BAG_OPEN, { detail }))

const visible = (e: Element) => {
  const r = e.getBoundingClientRect()
  return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight
}

/** A gota sai do botão e cai na sacola. Só depois de o servidor confirmar; quem pede menos movimento vai direto para a gaveta. */
export async function dropIntoBag(from: Element | null) {
  const target = [...document.querySelectorAll("[data-bag-target]")].find(visible)
  if (!from || !target || !visible(from) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const a = from.getBoundingClientRect(), b = target.getBoundingClientRect()
  const drop = document.createElement("span")
  drop.className = "bt-flying-drop"
  drop.setAttribute("aria-hidden", "true")
  document.body.append(drop)
  const x0 = a.left + a.width / 2, y0 = a.top, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2
  const lift = Math.min(y0, y1) - 70
  try {
    await drop.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) scale(.2)`, opacity: 0 },
        { transform: `translate(${x0 + (x1 - x0) * 0.12}px, ${y0 - 46}px) scale(1.15)`, opacity: 1, offset: 0.25, easing: "cubic-bezier(.4,0,.7,.4)" },
        { transform: `translate(${x0 + (x1 - x0) * 0.6}px, ${Math.max(20, lift)}px) scale(1)`, opacity: 1, offset: 0.7, easing: "cubic-bezier(.3,.2,.6,1)" },
        { transform: `translate(${x1}px, ${y1}px) scale(.35)`, opacity: 0.9 },
      ],
      { duration: 620 }
    ).finished
  } finally {
    drop.remove()
  }
}
