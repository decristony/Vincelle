/** Ícones de traço da casca de app (mesmo peso em toda a loja). */
type P = { size?: number }
const svg = (size: number) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true })

export const HomeIcon = ({ size = 22 }: P) => <svg {...svg(size)} fill="currentColor"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" /></svg>
export const HeartIcon = ({ size = 22, filled = false }: P & { filled?: boolean }) => <svg {...svg(size)} fill={filled ? "var(--sf-accent)" : "none"} stroke={filled ? "var(--sf-accent)" : "currentColor"}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.400 12 20 12 20z" /></svg>
export const SearchIcon = ({ size = 22 }: P) => <svg {...svg(size)}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.3-4.3" /></svg>
export const BagIcon = ({ size = 22 }: P) => <svg {...svg(size)}><path d="M5.500 8h13l-.8 12H6.3zM9 10.500V7a3 3 0 0 1 6 0v3.500" /></svg>
export const UserIcon = ({ size = 22 }: P) => <svg {...svg(size)}><circle cx="12" cy="8" r="3.7" /><path d="M4.800 20c1.200-3.600 4-5.400 7.200-5.400s6 1.800 7.200 5.400" /></svg>
export const BackIcon = ({ size = 22 }: P) => <svg {...svg(size)}><path d="M15 5l-7 7 7 7" /></svg>
export const PauseIcon = ({ size = 18 }: P) => <svg {...svg(size)}><path d="M9 6v12M15 6v12" /></svg>
export const PlayIcon = ({ size = 18 }: P) => <svg {...svg(size)} fill="currentColor"><path d="M8 6l10 6-10 6z" /></svg>
