"use client"

import Image from "next/image"
import { useEffect, useRef } from "react"
import { createGl, fit, type Gl } from "./gl"

/** Do dia para a noite: uma dobra de tecido sobe pela tela, troca a foto do centro e as palavras. */
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float p, time;
vec3 tone(float t) {
  vec3 c = vec3(.969, .961, .945);
  c = mix(c, vec3(.937, .878, .839), smoothstep(0., .24, t));
  c = mix(c, vec3(.804, .588, .486), smoothstep(.20, .46, t));
  c = mix(c, vec3(.478, .216, .141), smoothstep(.42, .68, t));
  c = mix(c, vec3(.200, .098, .070), smoothstep(.62, .86, t));
  return mix(c, vec3(.078, .071, .063), smoothstep(.80, 1., t));
}
float noise(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float wide = clamp(size.x / size.y, .5, 2.);
  float x = (uv.x - .5) * wide;
  float swell = sin(3.14159 * clamp(p * 1.05, 0., 1.));
  float fold = .20 * sin(x * 2.1 + 1.1 + p * 2.6) + .07 * sin(x * 5.3 - p * 4.2 + time * .22) + .03 * sin(x * 11. + p * 7. - time * .3);
  float edge = -.62 + 2.34 * p + fold * swell;
  float t = clamp((edge - uv.y) / .62 + .5, 0., 1.);
  float pleat = sin(x * 17. + fold * 16. + uv.y * 2.4) * .5 + .5;
  vec3 c = tone(t + (pleat - .5) * .10 * swell * (1. - abs(t * 2. - 1.)));
  c += vec3(.16, .085, .055) * pow(pleat, 5.) * swell * exp(-pow((t - .55) * 4.4, 2.)) * .55;
  gl_FragColor = vec4(c + (noise(gl_FragCoord.xy) - .5) * .016, 1.);
}`

const ramp = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
type Photo = { url: string; alt: string }

export function Shift({ before, after, day, night }: { before: [string, string]; after: [string, string]; day?: Photo; night?: Photo }) {
  const root = useRef<HTMLElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = root.current, canvas = surface.current
    if (!el || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    el.dataset.live = "true"
    // A placa de vídeo só é chamada quando a seção está perto, para não disputar com a capa
    let fx: Gl | null = null
    let frame = 0, now = -1, enter = -1, last = 0, seen = false
    const set = (k: string, v: number) => el.style.setProperty(k, v.toFixed(4))
    const draw = (time: number) => {
      frame = 0
      if (!fx) return
      const box = el.getBoundingClientRect(), h = canvas.clientHeight, room = box.height - h
      const goal = room > 0 ? Math.min(1, Math.max(0, -box.top / room)) : 0, come = Math.min(1, Math.max(0, 1 - box.top / h))
      const k = last ? 1 - Math.exp((-(time - last) / 1000) * 7) : 1
      last = time
      now = now < 0 ? goal : now + (goal - now) * k
      enter = enter < 0 ? come : enter + (come - enter) * k
      const wave = ramp(0.12, 0.78, now)
      fit(canvas)
      fx.gl.viewport(0, 0, canvas.width, canvas.height)
      fx.gl.uniform2f(fx.at("size"), canvas.width, canvas.height)
      fx.gl.uniform1f(fx.at("p"), wave)
      fx.gl.uniform1f(fx.at("time"), time / 1000)
      fx.gl.drawArrays(fx.gl.TRIANGLES, 0, 3)
      set("--abre", ramp(0.45, 1, enter))
      set("--noite", ramp(0.3, 0.62, now))
      set("--rola", now)
      set("--d1", ramp(0.6, 0.95, enter) + ramp(0.24, 0.42, now))
      set("--d2", ramp(0.7, 1, enter) + ramp(0.3, 0.48, now))
      set("--n1", ramp(0.56, 0.76, now))
      set("--n2", ramp(0.63, 0.84, now))
      if (Math.abs(now - goal) < 4e-4 && Math.abs(enter - come) < 4e-4 && (wave <= 0 || wave >= 1)) last = 0
      else wake()
    }
    const wake = () => { if (seen && !frame) frame = requestAnimationFrame(draw) }
    const watch = new IntersectionObserver(([e]) => { 
      seen = e.isIntersecting
      if (!seen) last = 0
      else if (!fx && !(fx = createGl(canvas, FRAGMENT, false))) {
        delete el.dataset.live
        watch.disconnect()
        return
      }
      wake()
    }, { rootMargin: "100% 0px" })
    watch.observe(el)
    window.addEventListener("scroll", wake, { passive: true })
    window.addEventListener("resize", wake)
    const lost = () => { delete el.dataset.live }
    canvas.addEventListener("webglcontextlost", lost)
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      window.removeEventListener("scroll", wake)
      window.removeEventListener("resize", wake)
      canvas.removeEventListener("webglcontextlost", lost)
      delete el.dataset.live
      fx?.free()
    }
  }, [])

  return (
    <section ref={root} className="ed-shift" aria-label={`${before.join(". ")}. ${after.join(". ")}`}>
      <div>
        <canvas ref={surface} aria-hidden="true" />
        {day && night && (
          <div className="ed-shift-photo">
            <div><Image src={day.url} alt={day.alt} fill sizes="(min-width: 1024px) 30vw, 60vw" /></div>
            <div><Image src={night.url} alt={night.alt} fill sizes="(min-width: 1024px) 30vw, 60vw" /></div>
          </div>
        )}
        <p className="sf-display" data-when="dia"><span><span>{before[0]}</span></span><span><span>{before[1]}</span></span></p>
        <p className="sf-display" data-when="noite"><span><span>{after[0]}</span></span><span><span>{after[1]}</span></span></p>
      </div>
    </section>
  )
}
