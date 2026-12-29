// Só na busca: um loading na raiz faria páginas inexistentes responderem 200 em vez de 404 (streaming).
export default function Loading() {
  return (
    <div className="sf-container py-10" aria-busy="true" aria-label="Carregando">
      <div className="bg-surface mb-6 h-10 w-1/2 animate-pulse rounded" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="bg-surface aspect-[4/5] animate-pulse rounded" />)}
      </div>
    </div>
  )
}
