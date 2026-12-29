/** O mínimo do Medusa que os cálculos do painel (vendas e relatório) importam, lendo os pedidos da demonstração. */
export const ContainerRegistrationKeys = { QUERY: "query" }
export class MedusaError extends Error {
  static Types = { INVALID_DATA: "invalid_data" }
  constructor(public type: string, message: string) { super(message) }
}
type Entrada = { input: { variables: { filters: { created_at: { $gte: Date; $lt?: Date } }; skip: number } } }
export const getOrdersListWorkflow = (container: unknown) => ({
  async run({ input: { variables: v } }: Entrada) {
    const { $gte, $lt } = v.filters.created_at
    const lista = (container as { created_at: string }[]).filter((o) => new Date(o.created_at) >= $gte && (!$lt || new Date(o.created_at) < $lt)).reverse()
    return { result: v.skip ? [] : lista }
  },
})
