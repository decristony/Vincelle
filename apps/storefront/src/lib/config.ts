/** Configuração por variável de ambiente (nada fixo no código). */
export const BACKEND_URL = (process.env.MEDUSA_BACKEND_URL || "http://localhost:9000").replace(/\/$/, "")
export const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""
export const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:8000").replace(/\/$/, "")
export const FALLBACK_THEME = process.env.STORE_THEME || "aurora"
/** Tempo máximo de cache do catálogo/aparência quando o backend não avisa (segundos). */
export const REVALIDATE = 60
