import Link from "next/link"

export default function NotFound() {
  return (
    <div className="sf-container py-20 text-center">
      <h1 className="sf-display mb-4 text-4xl">Página não encontrada</h1>
      <p className="text-muted mb-8">O endereço pode ter mudado ou o produto saiu do catálogo.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="sf-btn">Ir para a página inicial</Link>
        <Link href="/busca" className="sf-btn sf-btn-ghost">Ver todos os produtos</Link>
      </div>
    </div>
  )
}
