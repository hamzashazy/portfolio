"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { sortedProjects } from "@/data/projects";
import { CATEGORIES, type Category } from "@/data/types";
import { StatusPill } from "@/components/work/status-pill";

const N = sortedProjects.length;
const PARTICLES = 420; // ponytail: plain 2D canvas, WebGL only if this count grows 10x
const ARC_SEG = 20;
const ARC_LIFT = 0.07;
const TILT = 0.35; // axial tilt, rad
const TURN_MS = 40000;
const PULSE_MS = 3600;
const IDLE_FRAME_MS = 32; // the slow idle spin draws at about 30fps; dragging and fly-to run at full rate
const DRAG_PX = 6;
const TAU = Math.PI * 2;
const HOVER_SCALE = 1.15;
const FOCUS_RISE = 0.3; // a selected dot settles this far above centre, clear of the card
const MAX_PITCH = 1.1;

// Evenly spread unit vectors (golden-angle spiral), as xyz triples.
function fibonacci(n: number) {
  const a = new Float32Array(n * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2;
    const r = Math.sqrt(1 - y * y);
    a[i * 3] = Math.cos(golden * i) * r;
    a[i * 3 + 1] = y;
    a[i * 3 + 2] = Math.sin(golden * i) * r;
  }
  return a;
}

const SHELL = fibonacci(PARTICLES);
const DOTS = fibonacci(N);
const CATS = sortedProjects.map((p) => p.category);
const INITIALS = sortedProjects.map((p) => p.title.charAt(0).toUpperCase());

// One constellation per category: a nearest-neighbour chain through its dots,
// each link a slightly lifted great-circle arc. Built once at module load.
function buildArcs() {
  const arcs: { from: number; pts: Float32Array }[] = [];
  const dot = (a: number, b: number) =>
    DOTS[a * 3] * DOTS[b * 3] + DOTS[a * 3 + 1] * DOTS[b * 3 + 1] + DOTS[a * 3 + 2] * DOTS[b * 3 + 2];
  for (const { id } of CATEGORIES) {
    const left = CATS.flatMap((c, i) => (c === id ? [i] : []));
    let cur = left.shift();
    while (cur !== undefined && left.length) {
      let best = 0;
      for (let k = 1; k < left.length; k++) if (dot(cur, left[k]) > dot(cur, left[best])) best = k;
      const next = left.splice(best, 1)[0];
      const w = Math.acos(Math.max(-1, Math.min(1, dot(cur, next))));
      const pts = new Float32Array((ARC_SEG + 1) * 3);
      for (let s = 0; s <= ARC_SEG; s++) {
        const t = s / ARC_SEG;
        const ka = Math.sin((1 - t) * w) / Math.sin(w);
        const kb = Math.sin(t * w) / Math.sin(w);
        const lift = 1 + ARC_LIFT * Math.sin(Math.PI * t) * Math.min(1, w / 1.5);
        for (let d = 0; d < 3; d++) pts[s * 3 + d] = (DOTS[cur * 3 + d] * ka + DOTS[next * 3 + d] * kb) * lift;
      }
      arcs.push({ from: cur, pts });
      cur = next;
    }
  }
  return arcs;
}

const ARCS = buildArcs();

export function ProjectGlobe() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number>(-1);
  const [selected, setSelected] = useState<number>(-1);
  const [focus, setFocus] = useState<Category | null>(null);
  const [explored, setExplored] = useState(false);
  // Redraws; with a dot index, also turns the globe to face that dot.
  const wake = useRef<(flyTo?: number) => void>(() => {});
  const selectedRef = useRef(-1);
  const hoverRef = useRef(-1);
  const focusRef = useRef<Category | null>(null);

  const select = useCallback((i: number) => {
    selectedRef.current = i;
    setSelected(i);
    if (i >= 0) setExplored(true);
    wake.current(i);
  }, []);

  const toggleFocus = (c: Category) => {
    const next = focusRef.current === c ? null : c;
    focusRef.current = next;
    setFocus(next);
    setExplored(true);
    wake.current();
  };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let size = 0;
    let dpr = 1;
    let yaw = 0.6;
    let pitch = 0;
    let vYaw = 0;
    let vPitch = 0;
    let flying = false;
    let flyYaw = 0;
    let flyPitch = 0;
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let now = 0;
    let px = -1;
    let py = -1;
    let inView = false;
    let ready = false; // set once the page has loaded and gone idle, so the globe never competes with first paint
    let visible = !document.hidden;
    let raf = 0;
    const colors = { gold: "#b8962e", bar: "#0b2a20", card: "#ffffff", font: "ui-sans-serif, system-ui, sans-serif" };
    // Per-dot fill and letter colour, rebuilt on theme change.
    const fills: string[] = new Array(N).fill("#b8962e");
    const inks: string[] = new Array(N).fill("#ffffff");
    let grad: CanvasGradient | null = null;
    let fontStr = "700 12px sans-serif";
    // Screen x, y, z scratch buffers (preallocated, reused every frame).
    const proj = new Float32Array(N * 3);
    const shell = new Float32Array(PARTICLES * 3);
    const arc = new Float32Array((ARC_SEG + 1) * 3);
    // Per-dot hover scale, eased toward its target each frame.
    const scale = new Float32Array(N).fill(1);
    const order = Array.from({ length: N }, (_, i) => i);
    const byDepth = (a: number, b: number) => proj[a * 3 + 2] - proj[b * 3 + 2];
    const dimmed = (i: number) => focusRef.current !== null && CATS[i] !== focusRef.current;

    // Built once per resize or theme change, never per frame.
    const buildGrad = () => {
      if (!size) return;
      const c = size / 2;
      const R = size * 0.45;
      try {
        const g = ctx.createRadialGradient(c - R * 0.4, c - R * 0.4, R * 0.05, c + R * 0.1, c + R * 0.1, R * 1.1);
        g.addColorStop(0, `color-mix(in oklab, ${colors.gold} 14%, ${colors.card})`);
        g.addColorStop(1, `color-mix(in oklab, ${colors.gold} 50%, ${colors.card})`);
        grad = g;
      } catch {
        grad = null;
      }
    };

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      colors.gold = cs.getPropertyValue("--gold").trim() || colors.gold;
      colors.bar = cs.getPropertyValue("--bar").trim() || colors.bar;
      colors.card = cs.getPropertyValue("--card").trim() || colors.card;
      colors.font = getComputedStyle(document.body).fontFamily || colors.font;
      for (let i = 0; i < N; i++) {
        const v = cs.getPropertyValue(`--cat-${CATS[i]}`).trim() || colors.gold;
        fills[i] = v;
        // Light fills take the dark bar colour, mid and dark fills take white.
        const L = /oklch\(\s*([\d.]+)/.exec(v);
        inks[i] = L && parseFloat(L[1]) > 0.65 ? colors.bar : "#ffffff";
      }
      fontStr = `700 ${Math.round(dotR() * 0.95)}px ${colors.font}`;
      buildGrad();
      kick();
    };

    const hit = () => {
      if (px < 0) return -1;
      const rad = dotR() + 6;
      let best = -1;
      let bestZ = -2;
      for (let i = 0; i < N; i++) {
        const z = proj[i * 3 + 2];
        if (z < 0 || dimmed(i)) continue;
        const dx = proj[i * 3] - px;
        const dy = proj[i * 3 + 1] - py;
        if (dx * dx + dy * dy <= rad * rad && z > bestZ) {
          best = i;
          bestZ = z;
        }
      }
      return best;
    };
    const dotR = () => Math.max(10, 15 * (size / 520));

    const draw = () => {
      const c = size / 2;
      const R = size * 0.45;
      // Rotation is Ry(yaw) then Rx(pitch + tilt): four trig calls per frame, none per point.
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch + TILT), sp = Math.sin(pitch + TILT);
      const project = (src: Float32Array, out: Float32Array, n: number) => {
        for (let i = 0; i < n * 3; i += 3) {
          const x = src[i], y = src[i + 1], z = src[i + 2];
          const z1 = z * cy - x * sy;
          out[i] = c + (x * cy + z * sy) * R;
          out[i + 1] = c - (y * cp - z1 * sp) * R;
          out[i + 2] = y * sp + z1 * cp;
        }
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Soft sphere body under the particles.
      if (grad) {
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c, c, R, 0, TAU);
        ctx.fill();
      }

      // Particle shell: far side and near side are one batched fill each.
      project(SHELL, shell, PARTICLES);
      ctx.fillStyle = colors.gold;
      for (let pass = 0; pass < 2; pass++) {
        ctx.globalAlpha = pass === 0 ? 0.2 : 0.7;
        ctx.beginPath();
        for (let i = 0; i < PARTICLES * 3; i += 3) {
          const z = shell[i + 2];
          if ((z >= 0 ? 1 : 0) !== pass) continue;
          const s = pass === 0 ? 1.2 : 1.1 + z * 1.3;
          ctx.rect(shell[i] - s / 2, shell[i + 1] - s / 2, s, s);
        }
        ctx.fill();
      }

      // Constellations, each with a pulse travelling along it.
      ctx.lineWidth = 1.25;
      for (let a = 0; a < ARCS.length; a++) {
        const from = ARCS[a].from;
        const fade = dimmed(from) ? 0.15 : 1;
        project(ARCS[a].pts, arc, ARC_SEG + 1);
        ctx.strokeStyle = ctx.fillStyle = fills[from];
        for (let pass = 0; pass < 2; pass++) {
          ctx.globalAlpha = (pass === 0 ? 0.16 : 0.75) * fade;
          ctx.beginPath();
          for (let i = 3; i <= ARC_SEG * 3; i += 3) {
            if ((arc[i - 1] + arc[i + 2] >= 0 ? 1 : 0) !== pass) continue;
            ctx.moveTo(arc[i - 3], arc[i - 2]);
            ctx.lineTo(arc[i], arc[i + 1]);
          }
          ctx.stroke();
        }
        if (!reduce) {
          const t = ((now / PULSE_MS + a * 0.37) % 1) * ARC_SEG;
          const i = Math.min(ARC_SEG - 1, Math.floor(t)) * 3;
          const f = t - i / 3;
          const x = arc[i] + (arc[i + 3] - arc[i]) * f;
          const y = arc[i + 1] + (arc[i + 4] - arc[i + 1]) * f;
          const near = arc[i + 2] >= 0 ? 1 : 0.25;
          ctx.globalAlpha = 0.25 * near * fade;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = near * fade;
          ctx.beginPath();
          ctx.arc(x, y, 2, 0, TAU);
          ctx.fill();
        }
      }

      // Outer silhouette.
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = colors.gold;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c, c, R, 0, TAU);
      ctx.stroke();

      project(DOTS, proj, N);
      order.sort(byDepth);
      const r0 = dotR();
      ctx.font = fontStr;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let k = 0; k < N; k++) {
        const i = order[k];
        const z = proj[i * 3 + 2];
        const f = z >= 0;
        const r = (f ? r0 * (0.85 + 0.15 * z) : r0 * 0.55) * scale[i];
        const x = proj[i * 3];
        const y = proj[i * 3 + 1];
        ctx.globalAlpha = (f ? 1 : 0.28) * (dimmed(i) ? 0.22 : 1);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fillStyle = fills[i];
        ctx.fill();
        ctx.lineWidth = f ? 2 : 1;
        ctx.strokeStyle = colors.card;
        ctx.stroke();
        if (f) {
          ctx.fillStyle = inks[i];
          ctx.fillText(INITIALS[i], x, y + 0.5);
        }
        if (i === selectedRef.current && f) {
          ctx.beginPath();
          ctx.arc(x, y, r + 4, 0, TAU);
          ctx.strokeStyle = colors.gold;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // Hover test follows the moving dots; state changes only when the target changes.
      const h = dragging ? -1 : hit();
      canvas.style.cursor = h >= 0 ? "pointer" : "";
      if (h !== hoverRef.current) {
        hoverRef.current = h;
        setHover(h);
      }
      const label = labelRef.current;
      if (label && h >= 0) label.style.transform = `translate(${proj[h * 3]}px, ${proj[h * 3 + 1] - r0 * HOVER_SCALE - 8}px) translate(-50%, -100%)`;
    };

    // Eases per-dot scale toward its hover target.
    const easeScales = (dt: number) => {
      const k = reduce ? 1 : 1 - Math.exp(-dt / 70);
      for (let i = 0; i < N; i++) {
        const d = (i === hoverRef.current ? HOVER_SCALE : 1) - scale[i];
        scale[i] += Math.abs(d) < 0.002 ? d : d * k;
      }
    };

    const frame = (t: number) => {
      raf = 0;
      const busy = dragging || flying || Math.abs(vYaw) > 1e-5 || Math.abs(vPitch) > 1e-5 || hoverRef.current >= 0;
      if (!busy && lastT && t - lastT < IDLE_FRAME_MS - 4) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = lastT ? Math.min(64, t - lastT) : 16;
      lastT = t;
      now = t;
      if (!dragging) {
        if (flying) {
          // Shortest way round to the target yaw.
          const dy = ((((flyYaw - yaw) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
          const dp = flyPitch - pitch;
          const k = reduce ? 1 : 1 - Math.exp(-dt / 160);
          yaw += dy * k;
          pitch += dp * k;
          if (Math.abs(dy) + Math.abs(dp) < 0.002) flying = false;
        } else if (Math.abs(vYaw) > 1e-5 || Math.abs(vPitch) > 1e-5) {
          yaw += vYaw * dt;
          pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch + vPitch * dt));
          const k = Math.pow(0.0015, dt / 1000); // decays to ~0 in about a second
          vYaw *= k;
          vPitch *= k;
        } else if (!reduce && selectedRef.current < 0 && hoverRef.current < 0) {
          // Idle spin holds still under the pointer so a dot is easy to hit.
          yaw += (TAU / TURN_MS) * dt;
        }
      }
      easeScales(dt);
      draw();
      // With motion allowed the pulses never rest, so the loop runs whenever the globe is on screen.
      if ((!reduce || flying || dragging) && inView && visible) raf = requestAnimationFrame(frame);
      else lastT = 0;
    };

    function kick() {
      if (!raf && ready && inView && visible && document.documentElement.dataset.entered) raf = requestAnimationFrame(frame);
    }
    wake.current = (i) => {
      if (i !== undefined && i >= 0) {
        const x = DOTS[i * 3], y = DOTS[i * 3 + 1], z = DOTS[i * 3 + 2];
        vYaw = vPitch = 0;
        flyYaw = Math.atan2(-x, z);
        flyPitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.asin(y) - FOCUS_RISE - TILT));
        flying = true;
      }
      kick();
    };

    const resize = () => {
      const w = Math.round(wrap.clientWidth);
      if (!w) return;
      size = w;
      dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.5 : 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(w * dpr);
      fontStr = `700 ${Math.round(dotR() * 0.95)}px ${colors.font}`;
      buildGrad();
      kick();
    };

    const pos = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      px = ((e.clientX - b.left) / b.width) * size;
      py = ((e.clientY - b.top) / b.height) * size;
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      flying = false;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      vYaw = vPitch = 0;
      canvas.setPointerCapture(e.pointerId);
      pos(e);
      kick();
    };
    const onMove = (e: PointerEvent) => {
      pos(e);
      if (!dragging) {
        if (!raf) {
          // Resting globe (reduced motion): still refresh hover.
          const h = hit();
          canvas.style.cursor = h >= 0 ? "pointer" : "";
          if (h !== hoverRef.current) {
            hoverRef.current = h;
            setHover(h);
            const label = labelRef.current;
            if (label && h >= 0) label.style.transform = `translate(${proj[h * 3]}px, ${proj[h * 3 + 1] - dotR() * HOVER_SCALE - 8}px) translate(-50%, -100%)`;
            kick();
          }
        }
        return;
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      const k = 0.0075;
      yaw += dx * k;
      pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch + dy * k));
      // Velocity per ms, for inertia on release.
      vYaw = (dx * k) / 16;
      vPitch = (dy * k) / 16;
      kick();
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      pos(e);
      if (moved < DRAG_PX) {
        vYaw = vPitch = 0;
        const h = hit();
        if (h >= 0) select(h);
      } else if (reduce) {
        vYaw = vPitch = 0;
      }
      kick();
    };
    const onLeave = () => {
      if (dragging) return;
      px = py = -1;
      if (hoverRef.current !== -1) {
        hoverRef.current = -1;
        setHover(-1);
        kick();
      }
      canvas.style.cursor = "";
    };

    const io = new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (inView) kick();
    });
    const ro = new ResizeObserver(resize);
    const mo = new MutationObserver(readColors);
    const onVis = () => {
      visible = !document.hidden;
      if (visible) kick();
    };

    readColors();
    resize();
    // First frame is on the canvas before the entrance fade starts.
    if (size) {
      draw();
    }
    io.observe(canvas);
    ro.observe(wrap);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-entered"] });
    const start = () => {
      ready = true;
      kick();
    };
    const startTimer = setTimeout(start, 1200);
    document.addEventListener("visibilitychange", onVis);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(startTimer);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      wake.current = () => {};
    };
  }, [select]);

  const sel = selected >= 0 ? sortedProjects[selected] : null;

  return (
    <div className="mx-auto w-full">
      <div className="mx-auto w-[min(100%,540px,max(300px,calc(100svh-230px)))]">
        <div ref={wrapRef} className="relative aspect-square w-full">
          <div
            className="pointer-events-none absolute inset-x-[14%] bottom-[2%] h-[7%] rounded-[50%] bg-foreground/15 blur-xl"
            aria-hidden="true"
          />
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Globe of projects, linked by category. Drag to rotate, select a dot to open a project."
            className="absolute inset-0 size-full"
            style={{ touchAction: "pan-y" }}
          />
          <div
            ref={labelRef}
            className={`pointer-events-none absolute top-0 left-0 rounded-full bg-bar px-3 py-1 text-[13px] whitespace-nowrap text-bar-foreground ${hover >= 0 && !sel ? "opacity-100" : "opacity-0"}`}
            aria-hidden="true"
          >
            {hover >= 0 ? sortedProjects[hover].title : ""}
          </div>
          {sel ? (
            <div
              key={sel.slug}
              className="surface animate-rise absolute inset-x-2 bottom-2 rounded-2xl p-4 text-left shadow-lg"
              role="group"
              aria-label="Selected project"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg leading-tight font-bold">{sel.title}</h3>
                <StatusPill status={sel.status} />
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{sel.tagline}</p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <Link
                  href={`/work/${sel.slug}`}
                  className="group inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none pointer-coarse:min-h-11"
                >
                  View project
                  <span className="inline-block transition-transform duration-200 group-hover:translate-x-[3px]" aria-hidden="true">→</span>
                </Link>
                <button
                  type="button"
                  onClick={() => select(-1)}
                  className="inline-flex cursor-pointer items-center rounded-full border border-border px-3 py-1 text-xs focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:px-4"
                >
                  Back to globe
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <p
        className={`mx-auto mt-2 w-fit rounded-full bg-bar px-4 py-1.5 text-[13px] text-bar-foreground ${explored ? "" : "motion-safe:animate-pulse motion-safe:[animation-duration:3.5s]"}`}
      >
        <span className="pointer-coarse:hidden">Click a dot to explore my work</span>
        <span className="hidden pointer-coarse:inline">Tap a dot to explore my work</span>
      </p>

      <ul className="mx-auto mt-3 flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-[13px] text-muted-foreground" aria-label="Highlight a category">
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={focus === c.id}
              onClick={() => toggleFocus(c.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 transition-[background-color,color,opacity] duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none pointer-coarse:min-h-11 ${focus === c.id ? "bg-bar text-bar-foreground" : focus ? "opacity-50 hover:opacity-100" : "hover:text-foreground"}`}
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: `var(--cat-${c.id})` }} aria-hidden="true" />
              {c.short}
            </button>
          </li>
        ))}
      </ul>

      <ul className="sr-only">
        {sortedProjects.map((p) => (
          <li key={p.slug}>
            <Link href={`/work/${p.slug}`} prefetch={false}>{p.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
