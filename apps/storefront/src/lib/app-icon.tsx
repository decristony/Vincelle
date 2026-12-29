/** Ícone do app: a gota da marca sobre o fundo claro. Desenhado aqui porque o gerador de PNG não lê variáveis CSS. */
export function DropIcon({ side, color, background }: { side: number; color: string; background: string }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background }}>
      <svg width={side * 0.48} height={side * 0.64} viewBox="0 0 48 64">
        <path d="M24 1C24 1 46 25 46 41A22 22 0 0 1 2 41C2 25 24 1 24 1Z" fill={color} />
        <path d="M24 1 14 31 24 24 34 31Z" fill="#ffffff" opacity={0.34} />
        <path d="M17 46 11 59A22 22 0 0 0 37 59L31 46Z" fill="#7d1433" opacity={0.36} />
        <path d="M24 24 34 31 31 46H17L14 31Z" fill="#ffffff" opacity={0.5} />
      </svg>
    </div>
  )
}

/** Ícone do app: o "o" atravessado por três pontos de linha. */
export function StitchIcon({ side, letter, thread, background }: { side: number; letter: string; thread: string; background: string }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background }}>
      <svg width={side} height={side} viewBox="0 0 512 512" fill="none">
        <circle cx="256" cy="256" r="104" stroke={letter} strokeWidth="46" />
        <path d="M40 256h58M227 256h58M414 256h58" stroke={thread} strokeWidth="24" strokeLinecap="round" />
      </svg>
    </div>
  )
}

/** Ícone do app: o V em forma de lapela. */
export function LapelIcon({ side, letter, accent, background }: { side: number; letter: string; accent: string; background: string }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background }}>
      <svg width={side} height={side} viewBox="0 0 512 512">
        <path d="M70 110H170L256 420L151 245L182 214L133 215Z" fill={letter} />
        <path d="M442 110H342L256 420L361 245L330 214L379 215Z" fill={accent} />
      </svg>
    </div>
  )
}
