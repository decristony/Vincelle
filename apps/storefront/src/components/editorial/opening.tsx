import { LogoOutline } from "@/themes/vincelle/logo"

/**
 * Tela de carregamento: a logo se preenche enquanto as fotos da capa chegam e a tela abre como um blazer.
 * Toda vez que a página inicial é carregada (não ao navegar por dentro da loja). Espera no máximo 3 s, e um toque pula. Sem JavaScript ou com menos movimento, não existe.
 */
const SCRIPT = `(()=>{var h=document.documentElement,q=matchMedia("(prefers-reduced-motion: reduce)").matches;if(!q){h.dataset.motion="1";setTimeout(function(){if(!window.edMotion)delete h.dataset.motion},5000)}
if(q||location.pathname!="/")return;h.dataset.abre="espera";var t=performance.now(),d=0;function abre(){if(d>1)return;d=2;h.dataset.abre="abre";dispatchEvent(new Event("ed:abre"));setTimeout(function(){h.dataset.abre="fim"},1250)}
function go(){if(d)return;d=1;setTimeout(function(){if(d>1)return;h.dataset.abre="pronta";setTimeout(abre,480)},Math.max(0,1500-(performance.now()-t)))}
addEventListener("ed:mural",go);addEventListener("pointerdown",abre,{once:true});addEventListener("keydown",abre,{once:true});setTimeout(go,3000)})()`

export function Opening() {
  return (
    <div className="ed-open" data-opening aria-hidden="true">
      <i /><i />
      <div><div><LogoOutline /><LogoOutline /></div><b /><span>Carregando</span></div>
    </div>
  )
}

/** Fica no começo da página, antes de qualquer coisa ser pintada. */
export const MotionScript = () => <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
