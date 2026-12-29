import { useEffect, useRef } from 'react';
import { css, type Sky, skyAt } from './palette';
import { FRAGMENT, VERTEX } from './shader';
import { useSkyMinutes } from './skyTime';

/** Full-page animated sky. A CSS gradient shows through where WebGL is unavailable. */
export function SkyBackdrop() {
  const minutes = useSkyMinutes();
  const sky = skyAt(minutes);
  const latest = useRef<Sky>(sky);
  const redraw = useRef<() => void>(() => {});
  const canvas = useRef<HTMLCanvasElement>(null);
  latest.current = sky;

  useEffect(() => {
    // Text contrast and overscroll use the root color.
    document.documentElement.style.backgroundColor = css(sky.mid);
    redraw.current();
  });

  useEffect(() => {
    const el = canvas.current!;
    const gl = el.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    const program = gl.createProgram();
    const shaders = [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const;
    for (const [type, source] of shaders) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('Sky shader failed:', gl.getProgramInfoLog(program));
      el.hidden = true;
      return;
    }
    // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
    gl.useProgram(program);
    const at = (name: string) => gl.getUniformLocation(program, name);

    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let frame = 0;
    let last = 0;

    const draw = (ms: number) => {
      // Soft shapes need no retina pixels; this keeps the GPU quiet.
      const width = Math.round(el.clientWidth * 0.75);
      const height = Math.round(el.clientHeight * 0.75);
      if (el.width !== width || el.height !== height) {
        el.width = width;
        el.height = height;
        gl.viewport(0, 0, width, height);
      }
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      const s = latest.current;
      gl.uniform2f(at('uSize'), width, height);
      gl.uniform1f(at('uTime'), still.matches ? 20 : ms / 1000);
      gl.uniform2f(at('uPointer'), pointer.x, pointer.y);
      gl.uniform3fv(at('uTop'), s.top);
      gl.uniform3fv(at('uMid'), s.mid);
      gl.uniform3fv(at('uLow'), s.low);
      gl.uniform3fv(at('uHill'), s.hill);
      gl.uniform3fv(at('uCloud'), s.cloud);
      gl.uniform1f(at('uStars'), s.stars);
      gl.uniform1f(at('uAurora'), s.aurora);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (ms: number) => {
      frame = requestAnimationFrame(loop);
      if (ms - last < 33) return; // about 30 frames a second
      last = ms;
      draw(ms);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (still.matches) draw(0);
      else frame = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      pointer.tx = e.clientX / innerWidth - 0.5;
      pointer.ty = e.clientY / innerHeight - 0.5;
    };
    const resize = () => still.matches && draw(0);
    const lost = () => {
      cancelAnimationFrame(frame);
      el.hidden = true;
    };

    redraw.current = () => still.matches && draw(0);
    still.addEventListener('change', start);
    addEventListener('pointermove', move, { passive: true });
    addEventListener('resize', resize);
    el.addEventListener('webglcontextlost', lost);
    start();

    return () => {
      cancelAnimationFrame(frame);
      still.removeEventListener('change', start);
      removeEventListener('pointermove', move);
      removeEventListener('resize', resize);
      el.removeEventListener('webglcontextlost', lost);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${css(sky.top)}, ${css(sky.mid)} 50%, ${css(sky.low)})`,
        }}
      />
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
