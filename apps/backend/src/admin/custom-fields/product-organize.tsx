import { z } from "zod"
import { OrganizeShortcuts } from "../lib/organize-shortcuts"

/**
 * O painel do Medusa só reconhece campos extras em um export default com ESTE nome de função
 * (o plugin do Vite lê o arquivo por AST), mas o admin-sdk 2.23 não o exporta mais.
 * O campo serve apenas para mostrar os atalhos: não guarda nada no produto. API experimental:
 * conferir ao atualizar o Medusa.
 */
const unstable_defineCustomFieldsConfig = <T,>(config: T): T => config

const LABEL = "Criar novo / Create new"

export default unstable_defineCustomFieldsConfig({
  model: "product",
  link: [],
  forms: [
    {
      zone: "create",
      tab: "organize",
      fields: {
        organize_shortcuts: {
          label: LABEL,
          defaultValue: undefined,
          validation: z.any().optional(),
          component: OrganizeShortcuts,
        },
      },
    },
    {
      zone: "organize",
      fields: {
        organize_shortcuts: {
          label: LABEL,
          defaultValue: undefined,
          validation: z.any().optional(),
          component: OrganizeShortcuts,
        },
      },
    },
  ],
})
