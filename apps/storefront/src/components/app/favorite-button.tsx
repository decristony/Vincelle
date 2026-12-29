"use client"

import { usePathname, useRouter } from "next/navigation"
import { useSyncExternalStore } from "react"
import { FAVORITES_COOKIE, parseFavorites, serializeFavorites, toggleFavorite } from "@/lib/favorites"
import { HeartIcon } from "./icons"

const EVENT = "sf:favorites"
const YEAR = 60 * 60 * 24 * 365

const raw = () => document.cookie.split("; ").find((c) => c.startsWith(`${FAVORITES_COOKIE}=`))?.slice(FAVORITES_COOKIE.length + 1) ?? ""
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb)
  return () => window.removeEventListener(EVENT, cb)
}

export function FavoriteButton({ handle, title, className = "" }: { handle: string; title: string; className?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const on = parseFavorites(useSyncExternalStore(subscribe, raw, () => "")).includes(handle)

  function toggle() {
    const next = serializeFavorites(toggleFavorite(parseFavorites(raw()), handle))
    const secure = location.protocol === "https:" ? "; secure" : ""
    document.cookie = `${FAVORITES_COOKIE}=${next}; path=/; max-age=${YEAR}; samesite=lax${secure}`
    window.dispatchEvent(new Event(EVENT))
    if (pathname === "/favoritos") router.refresh()
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={on} aria-label={`Favoritar ${title}`} className={`grid h-11 w-11 place-items-center rounded-full transition-transform active:scale-90 ${className}`}>
      <HeartIcon filled={on} size={20} />
    </button>
  )
}
