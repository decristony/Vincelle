import { Albert_Sans, Archivo, Bricolage_Grotesque, Cabin, Cormorant_Garamond, Figtree, Fraunces, Golos_Text, Manrope, Philosopher } from "next/font/google"

// Baixadas no build e servidas pela loja (sem requisição ao Google no navegador do cliente — LGPD).
// Sem preload: ele vale para o arquivo todo, e cada loja baixaria as fontes de todos os temas. Assim o navegador
// só baixa a do tema em uso, com a fonte reserva de mesmas medidas até ela chegar.
export const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap", preload: false })
export const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap", preload: false })
export const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap", preload: false })
export const albert = Albert_Sans({ subsets: ["latin"], variable: "--font-albert", display: "swap", preload: false })
export const cabin = Cabin({ subsets: ["latin"], variable: "--font-cabin", display: "swap", preload: false })
export const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", preload: false })
export const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap", preload: false })
export const philosopher = Philosopher({ subsets: ["latin"], weight: "700", variable: "--font-philosopher", display: "swap", preload: false })
export const cormorant = Cormorant_Garamond({ subsets: ["latin"], variable: "--font-cormorant", display: "swap", preload: false })
export const golos = Golos_Text({ subsets: ["latin"], variable: "--font-golos", display: "swap", preload: false })
