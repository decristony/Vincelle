import { Fragment } from "react"

/** Título que entra palavra por palavra, por trás de uma máscara. O texto continua inteiro para leitor de tela e busca. */
export function Words({ text, from = 0 }: { text: string; from?: number }) {
  return text.split(" ").map((w, i) => <Fragment key={i}>{i > 0 && " "}<span className="ed-w" style={{ "--i": i + from } as React.CSSProperties}><span>{w}</span></span></Fragment>)
}
