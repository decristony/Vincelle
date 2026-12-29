"use client"
import { usePathname as useNextPathname } from "next/navigation"

/** O GitHub Pages usa barra no fim do endereço; os componentes da loja comparam sem ela. */
export const usePathname = () => useNextPathname().replace(/(.)\/$/, "$1")
