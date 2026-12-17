'use client'

import { useEffect, useRef } from 'react'
import { useTheme } from '@/contexts/ThemeContext'

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

/* The hero blob, raymarched: a sphere pushed around by a few slow waves while it turns gently. It
   runs on its own in the background and does not react to the pointer. The blob is filled with the
   About me portrait, bent a little by the surface like a lens, and its silhouette is crisp. */
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform sampler2D uTex;
uniform float uTexAspect; // width / height of the photo
uniform float uReady;     // 0..1, fades the photo in once it has loaded
uniform float uDark;

mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }

float waves(vec3 p, float t) {
  float amp = 0.11;
  float w = sin(p.x * 2.1 + t * 0.9) * sin(p.y * 2.4 + t * 0.7) * sin(p.z * 1.9 + t * 1.1);
  w += 0.5 * sin(p.x * 3.7 - t * 1.3 + p.z * 1.4) * sin(p.y * 3.1 + t * 0.6);
  return w * amp;
}

float map(vec3 p) {
  vec3 q = rotX(sin(uTime * 0.21) * 0.25) * rotY(uTime * 0.18) * p;
  return length(q) - 1.0 + waves(q, uTime);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.002, 0.0);
  return normalize(vec3(
    map(p + e.xyy) - map(p - e.xyy),
    map(p + e.yxy) - map(p - e.yxy),
    map(p + e.yyx) - map(p - e.yyx)));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);

  vec3 ro = vec3(0.0, 0.0, 4.0);
  vec3 rd = normalize(vec3(uv, -1.15));

  // closest pass of the ray to the centre, used to skip pixels that miss
  float tc = -dot(ro, rd);
  float closest = length(ro + rd * tc);
  vec4 col = vec4(0.0);

  if (closest < 1.45) {
    float t = tc - 1.6;
    float hit = -1.0;
    for (int i = 0; i < 80; i++) {
      float d = map(ro + rd * t);
      if (d < 0.001) { hit = t; break; }
      t += d * 0.6;
      if (t > tc + 1.6) break;
    }
    if (hit > 0.0) {
      vec3 p = ro + rd * hit;
      vec3 n = calcNormal(p);
      float ndv = max(dot(n, -rd), 0.0);

      // the photo covers the blob's footprint (about 0.34 of the short side from the centre) and
      // is bent by the surface normal
      vec2 b = uv / 0.36 + n.xy * 0.07;
      vec2 scale = uTexAspect < 1.0 ? vec2(1.0, uTexAspect) : vec2(1.0 / uTexAspect, 1.0);
      vec2 tuv = vec2(0.5, 0.6) + b * 0.5 * scale;
      vec3 tex = texture2D(uTex, clamp(tuv, 0.0, 1.0)).rgb;
      // muted and dimmed under the type: deeper on dark so white type reads, paler on light
      float luma = dot(tex, vec3(0.299, 0.587, 0.114));
      vec3 c = mix(vec3(luma), tex, 0.55);
      c = uDark > 0.5 ? c * 0.55 : mix(c * 1.05, vec3(0.98), 0.45);
      // a crisp silhouette: only the outermost pixel or two are blended, for anti-aliasing
      float a = smoothstep(0.0, 0.08, ndv) * uReady;
      col = vec4(c * a, a);
    }
  }

  gl_FragColor = vec4(col.rgb, col.a);
}
`

const PHOTO = '/Portfolio Assets/ProfilePicLarge-2026.png'

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(s))
    gl.deleteShader(s)
    return null
  }
  return s
}

/** Interactive WebGL blob behind the hero headline, filled with the About me portrait. Falls back to
    a still round crop of the photo without WebGL. */
export default function HeroPhotoBlob() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const darkRef = useRef(true)
  const redrawRef = useRef<() => void>(() => {})
  const { theme } = useTheme()

  // re-read the theme whenever it flips. The provider sets the <html> class in its own effect,
  // which runs after this one, so wait a frame before reading.
  useEffect(() => {
    const read = () => {
      darkRef.current = !document.documentElement.classList.contains('light')
      redrawRef.current()
    }
    read()
    const id = requestAnimationFrame(read)
    return () => cancelAnimationFrame(id)
  }, [theme])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true })
    if (!gl) {
      canvas.dataset.fallback = 'true'
      return
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERT)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) {
      canvas.dataset.fallback = 'true'
      return
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const u = {
      res: gl.getUniformLocation(prog, 'uRes'),
      time: gl.getUniformLocation(prog, 'uTime'),
      tex: gl.getUniformLocation(prog, 'uTex'),
      texAspect: gl.getUniformLocation(prog, 'uTexAspect'),
      ready: gl.getUniformLocation(prog, 'uReady'),
      dark: gl.getUniformLocation(prog, 'uDark'),
    }

    // the photo, as a texture. It is not a power of two, so no mipmaps and clamped edges (WebGL 1).
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    let texAspect = 1
    let loaded = false
    let ready = 0
    let disposed = false
    const img = new window.Image()
    img.decoding = 'async'
    img.onload = () => {
      if (disposed) return
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      texAspect = img.naturalWidth / img.naturalHeight
      loaded = true
      if (reduce || !raf) {
        ready = 1
        draw()
      }
    }
    img.src = encodeURI(PHOTO)

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let visible = true
    let last = performance.now()
    let time = 0

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect()
      // full sharpness on small canvases, where it is cheap; capped on big ones
      const dpr = Math.min(window.devicePixelRatio || 1, width < 600 ? 2 : 1.5)
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const draw = () => {
      gl.uniform2f(u.res, canvas.width, canvas.height)
      gl.uniform1f(u.time, time)
      gl.uniform1i(u.tex, 0)
      gl.uniform1f(u.texAspect, texAspect)
      gl.uniform1f(u.ready, ready)
      gl.uniform1f(u.dark, darkRef.current ? 1 : 0)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    redrawRef.current = draw

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      // slow: the blob is background motion, not a feature
      time += dt * 0.6
      if (loaded) ready = Math.min(1, ready + dt * 1.6)
      draw()
      raf = visible ? requestAnimationFrame(tick) : 0
    }

    const start = () => {
      if (reduce || raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !document.hidden
      if (visible) start()
      else stop()
    })
    io.observe(canvas)
    const onVis = () => {
      visible = !document.hidden
      if (visible) start()
      else stop()
    }

    const ro = new ResizeObserver(() => {
      resize()
      draw()
    })
    ro.observe(canvas)

    resize()
    draw()
    start()
    document.addEventListener('visibilitychange', onVis)

    return () => {
      disposed = true
      img.onload = null
      stop()
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      redrawRef.current = () => {}
      // no loseContext() here: a remount (strict mode, fast refresh) gets this same context back
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteBuffer(buf)
      gl.deleteTexture(texture)
    }
  }, [])

  return <canvas ref={canvasRef} className="hero-orb hero-photo-blob" aria-hidden />
}
