/** Cor da bolinha para cada banho. Nome fora da lista aparece só em texto. */
const FINISH: Record<string, string> = {
  "ouro rose": "linear-gradient(135deg,#f0c1ae,#c98572)",
  "ouro amarelo": "linear-gradient(135deg,#f0d48c,#c1922f)",
  ouro: "linear-gradient(135deg,#f0d48c,#c1922f)",
  rodio: "linear-gradient(135deg,#f1f3f6,#a9afba)",
  prata: "linear-gradient(135deg,#f1f3f6,#a9afba)",
  "rodio negro": "linear-gradient(135deg,#6d7078,#2c2e33)",
}
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase()

export const finishColor = (value: string): string | null => FINISH[plain(value)] ?? null
export const isFinishOption = (title: string) => /^(banho|metal|acabamento)$/.test(plain(title))
