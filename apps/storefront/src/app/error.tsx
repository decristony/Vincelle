"use client"

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="sf-container py-20 text-center" role="alert">
      <h1 className="sf-display mb-4 text-3xl">Não foi possível carregar esta página</h1>
      <p className="text-muted mb-8">A loja não respondeu a tempo. Tente de novo em alguns segundos.</p>
      <button type="button" className="sf-btn" onClick={reset}>Tentar de novo</button>
    </div>
  )
}
