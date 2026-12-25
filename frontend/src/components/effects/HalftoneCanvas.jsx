import { useEffect, useRef } from "react";
import { usePrefersReducedMotion, useWeakDevice, useVisible } from "../../lib/motion";
import { cn } from "../../lib/cn";

const VERT = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }";
const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
vec3 primary() { return vec3(0.043, 0.431, 0.310); }
vec3 accent() { return vec3(0.961, 0.647, 0.141); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float field = sin(uv.x * 5.0 + uTime * 0.7) * 0.5 + 0.5;
  float field2 = cos(uv.y * 4.0 - uTime * 0.55) * 0.5 + 0.5;
  float lum = 0.15 + 0.7 * field * field2;
  float d = distance(vec2(uv.x * aspect, uv.y), vec2(uPointer.x * aspect, uPointer.y));
  lum = clamp(lum - d * 0.45, 0.04, 1.0);
  float grid = 24.0;
  vec2 cell = fract(vec2(uv.x * grid * aspect, uv.y * grid)) - 0.5;
  float radius = 0.46 * lum;
  float dotMask = smoothstep(radius, radius - 0.08, length(cell));
  vec3 col = mix(primary(), accent(), smoothstep(0.15, 0.9, uv.x + 0.12 * sin(uTime * 0.5)));
  gl_FragColor = vec4(col, dotMask * 0.9);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
  return shader;
}

/**
 * Halftone shader: a WebGL fragment shader draws animated halftone dots in the brand
 * colours. Falls back to a CSS dot pattern when WebGL is missing, for reduced motion
 * (one static frame) and on weak devices.
 */
export default function HalftoneCanvas({ className }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const weak = useWeakDevice();
  const visible = useVisible(ref, "100px");
  const fallback = reduced || weak;

  useEffect(() => {
    if (fallback) return undefined;
    const canvas = ref.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false });
    if (!gl) { canvas.dataset.fallback = "1"; return undefined; }

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { canvas.dataset.fallback = "1"; return undefined; }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.dataset.fallback = "1"; return undefined; }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uPointer = gl.getUniformLocation(prog, "uPointer");
    const pointer = { x: 0.5, y: 0.5 };
    let raf = 0;
    let running = true;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = 1 - (e.clientY - rect.top) / rect.height;
    };

    const render = (now) => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, now * 0.001);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!running || !visible || document.hidden) return;
      render(now);
    };

    resize();
    render(0);
    const ro = new ResizeObserver(() => { resize(); render(performance.now()); });
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [fallback, visible]);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className={cn("halftone-fallback", className)}
        style={{
          backgroundImage: "radial-gradient(rgb(var(--c-primary) / .55) 1.6px, transparent 1.8px), radial-gradient(rgb(var(--c-accent) / .45) 1.4px, transparent 1.6px)",
          backgroundSize: "14px 14px, 18px 18px",
          backgroundPosition: "0 0, 7px 7px",
        }}
      />
    );
  }
  return <canvas ref={ref} aria-hidden="true" className={cn("block h-full w-full", className)} />;
}
