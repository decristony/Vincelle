"use client"

import { useSyncExternalStore } from "react"

const never = () => () => {}
const now = () => { const h = new Date().getHours(); return h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite" }

/** Saudação pela hora de quem está olhando. No servidor, "Olá". */
export function Hello() {
  return <>{useSyncExternalStore(never, now, () => "Olá")}</>
}
