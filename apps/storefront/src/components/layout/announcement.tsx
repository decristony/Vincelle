/** Aviso no topo (texto do painel). Some quando vazio. */
export function Announcement({ text }: { text: string }) {
  if (!text) return null
  return (
    <div className="sf-announce bg-announce text-on-announce px-4 py-2 text-center text-sm">
      <p>{text}</p>
    </div>
  )
}
