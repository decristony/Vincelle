"use client"
import { useSyncExternalStore, type ReactNode } from "react"
import { PieceGrid } from "@/components/editorial/card"
import type { Piece } from "@/lib/editorial"
import { FAVORITES_COOKIE, parseFavorites } from "@/lib/favorites"

const readFavorites = () => parseFavorites(document.cookie.split("; ").find((c) => c.startsWith(`${FAVORITES_COOKIE}=`))?.slice(FAVORITES_COOKIE.length + 1))
const subscribe = (cb: () => void) => { window.addEventListener("sf:favorites", cb); return () => window.removeEventListener("sf:favorites", cb) }

/** Favoritos na ordem em que foram guardados. `null` = o navegador ainda não leu a lista. */
export function Favorites({ pieces, empty }: { pieces: Piece[]; empty: ReactNode }) {
  const saved = useSyncExternalStore<string | null>(subscribe, () => readFavorites().join("."), () => null)
  if (saved === null) return <div className="min-h-[50vh]" />
  const list = saved.split(".").flatMap((h) => pieces.find((p) => p.handle === h) ?? [])
  return list.length ? <PieceGrid pieces={list} priorityFirst={4} /> : empty
}
