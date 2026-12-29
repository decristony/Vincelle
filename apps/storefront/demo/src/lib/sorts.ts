export type SortKey = "relevancia" | "novidades" | "menor-preco" | "maior-preco"
export const SORTS: { key: SortKey; label: string }[] = [
  { key: "relevancia", label: "Relevância" },
  { key: "novidades", label: "Novidades" },
  { key: "menor-preco", label: "Menor preço" },
  { key: "maior-preco", label: "Maior preço" },
]
