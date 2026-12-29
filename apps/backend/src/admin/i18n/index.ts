import { en } from "./en"

// Nomes das telas próprias no menu (translationNs: "loja" em cada page.tsx).
// Os demais textos usam t() de ../lib/i18n.
const MENU = ["Visão geral", "Aparência da loja", "Importar produtos", "Cadastro em massa", "Relatórios", "Preços rápidos", "Idioma"]
const menu = (translate: (pt: string) => string) => ({ loja: Object.fromEntries(MENU.map((m) => [m, translate(m)])) })

/** Com a marca do cliente no painel (admin-brand.ts), a tela de entrada diz o nome da loja. */
const brand = typeof window === "undefined" ? undefined : (window as { __ADMIN_BRAND__?: { name: string } }).__ADMIN_BRAND__
const login = (title: (name: string) => string) => (brand ? { translation: { login: { title: title(brand.name) } } } : {})

export default {
  en: { ...menu((m) => en[m]), ...login((n) => `${n} admin`) },
  ptBR: { ...menu((m) => m), ...login((n) => `Painel da ${n}`) },
  ptPT: { ...menu((m) => m), ...login((n) => `Painel da ${n}`) },
}
