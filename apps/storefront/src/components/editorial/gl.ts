/** WebGL mínimo: um retângulo que cobre a tela e um fragment shader. Devolve null sem WebGL ou sem placa de vídeo (desenhar pelo processador travaria a página). */
export type Gl = { gl: WebGLRenderingContext; at: (name: string) => WebGLUniformLocation | null; free: () => void }

export function createGl(canvas: HTMLCanvasElement, fragment: string, alpha: boolean): Gl | null {
  const gl = canvas.getContext("webgl", { alpha, antialias: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true })
  if (!gl) return null
  const program = gl.createProgram()
  const sources: [number, string][] = [
    [gl.VERTEX_SHADER, "attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }"],
    [gl.FRAGMENT_SHADER, fragment],
  ]
  for (const [type, source] of sources) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn("Efeito desligado:", gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const a = gl.getAttribLocation(program, "a")
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  const cache = new Map<string, WebGLUniformLocation | null>()
  return {
    gl,
    at: (name) => {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name))
      return cache.get(name) ?? null
    },
    free: () => {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

/** Ajusta o canvas ao tamanho na tela; densidade limitada para não pesar em celular. */
export function fit(canvas: HTMLCanvasElement) {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
  const w = Math.max(1, Math.round(canvas.clientWidth * ratio)), h = Math.max(1, Math.round(canvas.clientHeight * ratio))
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  return ratio
}
