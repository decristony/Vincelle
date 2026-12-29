"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { PauseIcon, PlayIcon } from "../app/icons"
import type { Mural } from "@/lib/mural"
import { createGl, fit } from "./gl"

/** Três fileiras de fotos numa superfície côncava: retas no centro, curvas e levemente esticadas nas bordas. */
const FRAGMENT = `
precision highp float;
uniform vec2 size, card, grid;
uniform float gap, radius, half_w, ratio, sharp;
uniform vec3 pos, amount, first;
uniform sampler2D photos, soft;

float row(vec3 v, float r) { return r < .5 ? v.x : (r < 1.5 ? v.y : v.z); }

vec4 photo(vec2 p) {
  vec2 pitch = card + gap;
  float r = floor(p.y / pitch.y + 1.5);
  if (r < 0. || r > 2.) return vec4(0.);
  float f = p.x / pitch.x + row(pos, r);
  float k = floor(f + .5);
  vec2 q = vec2((f - k) * pitch.x, p.y - (r - 1.) * pitch.y);
  vec2 c = abs(q) - card * .5 + radius;
  float edge = length(max(c, 0.)) + min(max(c.x, c.y), 0.) - radius;
  float a = clamp(.5 - edge, 0., 1.);
  if (a <= 0.) return vec4(0.);
  float i = floor(mod(k + .5, row(amount, r))) + row(first, r);
  vec2 cell = vec2(floor(mod(i + .5, grid.x)), floor((i + .5) / grid.x));
  vec2 uv = clamp(q / card + .5, .003, .997);
  vec2 at = (cell + uv) / grid;
  vec3 c3 = sharp >= 1. ? texture2D(photos, at).rgb : sharp <= 0. ? texture2D(soft, at).rgb : mix(texture2D(soft, at).rgb, texture2D(photos, at).rgb, sharp);
  return vec4(c3 * a, a);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - size * .5;
  float x = p.x / half_w;
  p.y /= 1. + .36 * x * x;
  float e = smoothstep(.72, 1.1, abs(x));
  vec4 color;
  if (e < .003) color = photo(p);
  else {
    float e2 = e * e;
    float ny = min(abs(p.y) / (size.y * .5), 1.2);
    float zoom = 1. + .18 * e2;
    vec4 sum = vec4(0.);
    for (int i = 0; i < 9; i++) {
      float t = float(i) / 8. - .5;
      vec2 d = p + vec2(t * 6. * ratio * e, (fract(float(i) * .618) - .5) * 2. * ratio * e);
      sum += photo(vec2(d.x * (1. - .03 * e2) / zoom, d.y / (zoom * (1. + .32 * e2 * (.55 + .45 * ny)))));
    }
    color = sum / 9.;
  }
  float side = gl_FragCoord.x / size.x;
  color *= smoothstep(0., .02, side) * smoothstep(0., .02, 1. - side);
  gl_FragColor = color;
}`

const DIR = [-1, 1, -1]
const SPEED = 16
const PHONE = "(max-width: 809px)"
const address = (m: Mural, phone: boolean) => `/api/mural?t=${phone ? "p" : "g"}&v=${m.version}`

/** Baixa e decodifica fora da linha principal, para a página não travar enquanto a imagem chega. */
async function bitmap(src: string) {
  try {
    const img = new Image()
    img.src = src
    await img.decode()
    return await createImageBitmap(img)
  } catch {
    return null
  }
}

export function Wall({ mural, children }: { mural: Mural; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)
  const [paused, setPaused] = useState(false)
  const [flat, setFlat] = useState(false)
  const pausedRef = useRef(false)
  const key = JSON.stringify(mural)

  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => {
    const el = root.current, canvas = surface.current
    if (!el || !canvas) return
    const m = JSON.parse(key) as Mural, done = () => window.dispatchEvent(new Event("ed:mural"))
    const fx = createGl(canvas, FRAGMENT, true)
    if (!fx) {
      const id = requestAnimationFrame(() => { setFlat(true); done() })
      return () => cancelAnimationFrame(id)
    }
    const { gl, at } = fx
    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pos = [0.15, 0.55, 0.35], speed = [0, 0, 0]
    const drag = { row: -1, x: 0, from: 0, last: 0, time: 0, v: 0 }
    let frame = 0, before = 0, seen = true, sharp = 0, sharpAt = 0, slow = 0, texture: WebGLTexture | null = null, soft: WebGLTexture | null = null, alive = true, wide = 0, push = 0
    const measure = () => {
      const phone = el.clientWidth < 810
      return phone ? { w: 168, h: 240, gap: 10 } : { w: 312, h: 388, gap: 16 }
    }

    function upload(unit: number, old: WebGLTexture | null, image: ImageBitmap) {
      const t = old ?? gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, t)
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      image.close()
      return t
    }
    async function photos() {
      const c = measure()
      wide = c.w
      if (!soft) {
        const small = await bitmap(m.blur)
        if (!alive) return
        if (small) soft = upload(1, soft, small)
        wake()
      }
      const full = await bitmap(address(m, window.matchMedia(PHONE).matches))
      if (!alive) return
      if (full) texture = upload(0, texture, full)
      wake()
      done()
    }

    function draw(now: number) {
      frame = 0
      const dt = before ? Math.min(0.05, (now - before) / 1000) : 0
      // Aparelho que não acompanha o desenho: as fotos ficam paradas, e só se movem com o dedo
      if (before && texture) slow = now - before > 45 ? slow + 1 : Math.max(0, slow - 1)
      const calm = still.matches || slow >= 6
      before = now
      const c = measure(), step = c.w + c.gap, ease = 1 - Math.exp(-dt * 2.5)
      let moving = false
      // As fileiras chegam correndo e assentam no passo normal
      push = calm || push < 0.01 ? 0 : push - push * dt * 1.7
      for (let r = 0; r < 3; r++) {
        if (drag.row === r) continue
        const goal = pausedRef.current || calm ? 0 : (DIR[r] * SPEED) / step
        speed[r] = calm && drag.row < 0 && Math.abs(speed[r]) < 0.1 ? 0 : speed[r] + (goal - speed[r]) * ease
        pos[r] += speed[r] * dt * (1 + push)
        if (Math.abs(speed[r]) > 1e-4) moving = true
      }
      if (soft || texture) {
        if (texture) {
          sharpAt ||= now
          sharp = calm ? 1 : Math.min(1, (now - sharpAt) / 700)
        }
        const k = fit(canvas!)
        gl.viewport(0, 0, canvas!.width, canvas!.height)
        gl.uniform2f(at("size"), canvas!.width, canvas!.height)
        gl.uniform2f(at("card"), c.w * k, c.h * k)
        gl.uniform2f(at("grid"), m.cols, m.lines)
        gl.uniform1i(at("photos"), 0)
        gl.uniform1i(at("soft"), 1)
        gl.uniform1f(at("gap"), c.gap * k)
        gl.uniform1f(at("radius"), 8 * k)
        gl.uniform1f(at("ratio"), k)
        gl.uniform1f(at("sharp"), sharp)
        gl.uniform1f(at("half_w"), Math.max(canvas!.clientWidth / 2, 300) * k)
        gl.uniform3f(at("pos"), pos[0], pos[1], pos[2])
        gl.uniform3f(at("amount"), m.rows[0], m.rows[1], m.rows[2])
        gl.uniform3f(at("first"), 0, m.rows[0], m.rows[0] + m.rows[1])
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      if (seen && !document.hidden && (moving || drag.row >= 0 || (texture && sharp < 1) || (!pausedRef.current && !calm))) frame = requestAnimationFrame(draw)
    }
    function wake() {
      if (frame) return
      before = 0
      frame = requestAnimationFrame(draw)
    }

    const down = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest("a,button")) return
      const c = measure(), box = el.getBoundingClientRect()
      drag.row = Math.min(2, Math.max(0, Math.floor((e.clientY - box.top - box.height / 2) / (c.h + c.gap) + 1.5)))
      Object.assign(drag, { x: e.clientX, from: pos[drag.row], last: e.clientX, time: performance.now(), v: 0 })
      el.setPointerCapture(e.pointerId)
      el.dataset.drag = "true"
      wake()
    }
    const move = (e: PointerEvent) => {
      if (drag.row < 0) return
      const c = measure(), now = performance.now(), step = c.w + c.gap
      drag.v = drag.v * 0.4 + ((e.clientX - drag.last) / Math.max(1, now - drag.time)) * 0.6
      drag.last = e.clientX
      drag.time = now
      pos[drag.row] = drag.from - (e.clientX - drag.x) / step
    }
    const up = () => {
      if (drag.row < 0) return
      const c = measure()
      speed[drag.row] = still.matches || performance.now() - drag.time > 80 ? 0 : Math.max(-6, Math.min(6, (-drag.v * 1000) / (c.w + c.gap)))
      drag.row = -1
      delete el.dataset.drag
      wake()
    }
    const lost = (e: Event) => { e.preventDefault(); setFlat(true) }
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake() })
    const resize = new ResizeObserver(() => { if (wide && measure().w !== wide) photos(); wake() })
    watch.observe(el)
    resize.observe(el)
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    el.addEventListener("ed:wake", wake)
    canvas.addEventListener("webglcontextlost", lost)
    document.addEventListener("visibilitychange", wake)
    const rush = () => { push = 26; wake() }
    if (/espera|pronta/.test(document.documentElement.dataset.abre ?? "")) window.addEventListener("ed:abre", rush, { once: true })
    else rush()
    photos()
    return () => {
      window.removeEventListener("ed:abre", rush)
      alive = false
      cancelAnimationFrame(frame)
      watch.disconnect()
      resize.disconnect()
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      el.removeEventListener("ed:wake", wake)
      canvas.removeEventListener("webglcontextlost", lost)
      document.removeEventListener("visibilitychange", wake)
      gl.deleteTexture(texture)
      gl.deleteTexture(soft)
      fx.free()
    }
  }, [key])

  return (
    <section className="ed-wall" aria-labelledby="capa-titulo">
      <link rel="preload" as="image" href={address(mural, false)} media="(min-width: 810px)" fetchPriority="high" />
      <link rel="preload" as="image" href={address(mural, true)} media={PHONE} fetchPriority="high" />
      <div ref={root} className="ed-wall-in">
        {flat ? (
          <div className="ed-wall-flat" aria-hidden="true" style={{ "--mural-g": `url("${address(mural, false)}")`, "--mural-p": `url("${address(mural, true)}")` } as React.CSSProperties}>
            {mural.rows.map((n, r) => (
              <div key={r}>
                {Array.from({ length: n }, (_, i) => {
                  const k = mural.rows.slice(0, r).reduce((x, y) => x + y, 0) + i
                  return <i key={i} style={{ backgroundSize: `${mural.cols * 100}% ${mural.lines * 100}%`, backgroundPosition: `${((k % mural.cols) / Math.max(1, mural.cols - 1)) * 100}% ${(Math.floor(k / mural.cols) / Math.max(1, mural.lines - 1)) * 100}%` }} />
                })}
              </div>
            ))}
          </div>
        ) : <canvas ref={surface} aria-hidden="true" />}
        <div className="ed-wall-veil" aria-hidden="true" />
        <div className="ed-wall-copy">{children}</div>
      </div>
      {!flat && (
        <button type="button" className="ed-wall-pause" aria-label={paused ? "Continuar o movimento das fotos" : "Pausar o movimento das fotos"} onClick={() => { setPaused((p) => !p); requestAnimationFrame(() => root.current?.dispatchEvent(new Event("ed:wake"))) }}>
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>
      )}
    </section>
  )
}
