import { defineRouteConfig } from "@medusajs/admin-sdk"
import { GlobeEurope } from "@medusajs/icons"
import { Container, Heading, Label, RadioGroup, Text, toast } from "@medusajs/ui"
import { useTranslation } from "react-i18next"
import { isPortuguese, t } from "../../../lib/i18n"

/** Idiomas oferecidos ao lojista. O código é o do painel do Medusa. */
const LANGUAGES = [
  { code: "ptBR", name: "Português (Brasil)" },
  { code: "en", name: "English" },
]

const LanguagePage = () => {
  // O hook faz a tela (e o menu) atualizarem na hora ao trocar
  const { i18n } = useTranslation()
  const current = isPortuguese() ? "ptBR" : "en"

  const change = async (code: string) => {
    await i18n.changeLanguage(code)
    toast.success(t(t("Idioma alterado")))
  }

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h1">{t("Idioma")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {t(t("Idioma do painel neste navegador. Não muda o idioma da loja nem o dos outros usuários."))}
        </Text>
      </div>
      <RadioGroup className="flex flex-col gap-y-3 px-6 py-4" value={current} onValueChange={change} aria-label={t("Idioma")}>
        {LANGUAGES.map((l) => (
          <div key={l.code} className="flex items-center gap-x-3">
            <RadioGroup.Item id={`lang-${l.code}`} value={l.code} />
            <Label htmlFor={`lang-${l.code}`} size="small">
              {l.name}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Idioma",
  translationNs: "loja",
  icon: GlobeEurope,
})

export default LanguagePage
