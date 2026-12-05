import { useEffect, useRef, useState } from "react";
import {
  beep,
  preloadVoices,
  speak,
  startHum,
  startKlaxonLoop,
  stopHum,
  stopKlaxonLoop,
} from "@/lib/joshua/audio";
import {
  createWar,
  launchAtCity,
  markReady,
  moveSelectedUnit,
  selectUnit,
  stepWar,
  totals,
  type WarState,
} from "@/lib/joshua/war";
import {
  CONTINENTS,
  lerpArc,
  project,
  sideLabel,
  unproject,
  type Side,
} from "@/lib/joshua/world";
import { cn } from "@/lib/utils";

export function WarMap({
  player,
  onQuit,
  onOver,
  onDefcon,
}: {
  player: Side;
  onQuit: () => void;
  onOver: (state: WarState) => void;
  onDefcon?: (level: 1 | 2 | 3 | 4 | 5) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<WarState>(createWar(player));
  const onOverRef = useRef(onOver);
  const onDefconRef = useRef(onDefcon);
  const [view, setView] = useState(stateRef.current);
  const lastDefcon = useRef(stateRef.current.defcon);
  const lastBurst = useRef(0);
  const lastMissile = useRef(0);
  const lastVoice = useRef(0);
  const reported = useRef(false);
  onOverRef.current = onOver;
  onDefconRef.current = onDefcon;

  useEffect(() => {
    void preloadVoices();
    startHum();
    return () => {
      stopHum();
      stopKlaxonLoop();
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hud = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      acc += dt;
      hud += dt;
      const step = 1 / 60;
      while (acc >= step) {
        stateRef.current = stepWar(stateRef.current, step);
        acc -= step;
      }
      const s = stateRef.current;
      if (s.defcon !== lastDefcon.current) {
        lastDefcon.current = s.defcon;
        beep(s.defcon <= 2 ? "alert" : "tick");
        onDefconRef.current?.(s.defcon);
        if (s.defcon <= 2) startKlaxonLoop();
        else stopKlaxonLoop();
      }
      if (s.bursts.length > lastBurst.current) beep("boom");
      lastBurst.current = s.bursts.length;
      if (s.missiles.length > lastMissile.current) beep("launch");
      lastMissile.current = s.missiles.length;
      if (s.voiceSeq !== lastVoice.current && s.voice) {
        lastVoice.current = s.voiceSeq;
        speak(s.voice, s.caption);
      }
      if (s.phase === "over") stopKlaxonLoop();
      drawWar(canvasRef.current, wrapRef.current, s);
      if (hud > 0.1) {
        hud = 0;
        setView(s);
      }
      if (s.phase === "over" && !reported.current) {
        reported.current = true;
        setView(s);
        onOverRef.current(s);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(() =>
      drawWar(canvasRef.current, wrapRef.current, stateRef.current),
    );
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  function hit(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const s = stateRef.current;
    const city = nearest(
      s.cities.map((c) => ({
        id: c.id,
        ...project(c.lon, c.lat, rect.width, rect.height),
      })),
      x,
      y,
      32,
    );
    const unit = nearest(
      s.units
        .filter((u) => !u.destroyed)
        .map((u) => ({
          id: u.id,
          ...project(u.lon, u.lat, rect.width, rect.height),
        })),
      x,
      y,
      30,
    );

    if (s.phase === "deploy") {
      if (unit) {
        const u = s.units.find((n) => n.id === unit);
        if (u?.side === s.player) {
          stateRef.current = selectUnit(s, unit);
          beep("ok");
          return;
        }
      }
      if (s.selectedUnitId) {
        const geo = unproject(x, y, rect.width, rect.height);
        stateRef.current = moveSelectedUnit(s, geo.lon, geo.lat);
        beep("key");
      }
      return;
    }

    if (s.phase === "engage") {
      if (unit) {
        const u = s.units.find((n) => n.id === unit);
        if (u?.side === s.player && u.missiles > 0) {
          stateRef.current = selectUnit(s, unit);
          beep("ok");
          return;
        }
      }
      if (city && s.selectedUnitId) {
        stateRef.current = launchAtCity(s, city);
      }
    }
  }

  const t = totals(view);
  const phaseLabel =
    view.phase === "deploy"
      ? "DEPLOY FORCES"
      : view.phase === "defcon"
        ? "DEFCON CLOCK"
        : view.phase === "engage"
          ? "WEAPONS FREE"
          : "SIMULATION COMPLETE";
  const hint =
    view.phase === "deploy"
      ? "DRAG YOUR UNITS · PRESS READY"
      : view.phase === "defcon"
        ? "HOLD FOR AUTHORIZATION"
        : view.phase === "engage"
          ? view.selectedUnitId
            ? "CLICK AN ENEMY CITY TO LAUNCH"
            : "CLICK A FRIENDLY UNIT, THEN AN ENEMY CITY"
          : "WINNER: NONE";

  return (
    <div className="absolute inset-0 flex min-h-0 flex-col">
      <div ref={wrapRef} className="relative min-h-0 flex-1 bg-crt">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block size-full touch-none"
          onPointerDown={(e) => hit(e.clientX, e.clientY)}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-crt/70 px-3 py-2 text-[11px] tracking-wide text-phosphor">
          <span className="phosphor-hot">{phaseLabel}</span>
          <span className="text-phosphor-dim">
            {sideLabel(player)} · USA {t.usaDead.toFixed(1)}M · USSR {t.ussrDead.toFixed(1)}M
          </span>
          <span className="text-phosphor-dim">AMMO {t.playerAmmo}</span>
        </div>
        {view.caption ? (
          <div className="pointer-events-none absolute inset-x-3 top-12 z-20 max-w-xl border border-phosphor/25 bg-crt/80 px-3 py-2">
            <p className="text-[10px] tracking-wide text-phosphor-dim">JOSHUA</p>
            <p className="phosphor-hot text-sm leading-snug">{view.caption}</p>
          </div>
        ) : null}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center gap-2 bg-crt/80 px-3 py-2">
          {view.phase === "deploy" ? (
            <button
              type="button"
              onClick={() => {
                stateRef.current = markReady(stateRef.current);
                beep("ok");
              }}
              className="pointer-events-auto min-h-11 border border-phosphor px-3 text-xs tracking-wide text-phosphor hover:bg-phosphor hover:text-crt"
            >
              READY
            </button>
          ) : null}
          <p className="min-w-0 flex-1 truncate text-[11px] text-phosphor-dim">
            {hint} · {view.log[view.log.length - 1]}
          </p>
          <button
            type="button"
            onClick={onQuit}
            className="pointer-events-auto min-h-11 border border-phosphor/30 px-3 text-xs tracking-wide text-phosphor-dim hover:border-phosphor hover:text-phosphor"
          >
            TERMINATE
          </button>
        </div>
      </div>
    </div>
  );
}

function nearest(
  pts: { id: string; x: number; y: number }[],
  x: number,
  y: number,
  r: number,
) {
  let best: string | null = null;
  let bestD = r;
  for (const p of pts) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p.id;
    }
  }
  return best;
}

function mapSize(canvas: HTMLCanvasElement, wrap: HTMLDivElement) {
  const wr = wrap.getBoundingClientRect();
  const cr = canvas.getBoundingClientRect();
  const w = Math.max(wr.width, cr.width, wrap.clientWidth, canvas.clientWidth);
  const h = Math.max(wr.height, cr.height, wrap.clientHeight, canvas.clientHeight);
  return { w: Math.floor(w), h: Math.floor(h) };
}

function drawWar(
  canvas: HTMLCanvasElement | null,
  wrap: HTMLDivElement | null,
  s: WarState,
) {
  if (!canvas || !wrap) return;
  let { w, h } = mapSize(canvas, wrap);
  if (w < 8 || h < 8) {
    w = Math.max(320, Math.floor(window.innerWidth - 16));
    h = Math.max(280, Math.floor(window.innerHeight - 120));
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bw = Math.floor(w * dpr);
  const bh = Math.floor(h * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ox = (Math.random() - 0.5) * s.shake * 0.7;
  const oy = (Math.random() - 0.5) * s.shake * 0.7;
  ctx.save();
  ctx.translate(ox, oy);

  ctx.fillStyle = "#0c0a06";
  ctx.fillRect(-8, -8, w + 16, h + 16);

  ctx.strokeStyle = "rgba(232,184,74,0.16)";
  ctx.lineWidth = 1;
  for (let lon = -150; lon <= 180; lon += 30) {
    const a = project(lon, 76, w, h);
    const b = project(lon, -56, w, h);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let lat = 60; lat >= -40; lat -= 20) {
    const a = project(-168, lat, w, h);
    const b = project(188, lat, w, h);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(232,184,74,0.28)";
  ctx.strokeStyle = "rgba(255,226,154,0.75)";
  ctx.lineWidth = 1.6;
  for (const ring of CONTINENTS) {
    ctx.beginPath();
    ring.forEach(([lon, lat], i) => {
      const p = project(lon, lat, w, h);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const sweep = (s.elapsed % 6) / 6;
  const origin = project(-105, 39, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.arc(origin.x, origin.y, Math.max(w, h), 0, Math.PI * 2);
  ctx.clip();
  const ang = sweep * Math.PI * 2 - Math.PI / 2;
  const grad = ctx.createLinearGradient(
    origin.x,
    origin.y,
    origin.x + Math.cos(ang) * 400,
    origin.y + Math.sin(ang) * 400,
  );
  grad.addColorStop(0, "rgba(232,184,74,0.18)");
  grad.addColorStop(1, "rgba(232,184,74,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  ctx.arc(origin.x, origin.y, Math.max(w, h), ang - 0.18, ang);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.font = `600 ${w < 520 ? 10 : 12}px 'Share Tech Mono', monospace`;
  ctx.fillStyle = "rgba(255,226,154,0.55)";
  const usa = project(-100, 40, w, h);
  const ussr = project(80, 58, w, h);
  ctx.fillText("UNITED STATES", usa.x - 48, usa.y);
  ctx.fillText("SOVIET UNION", ussr.x - 40, ussr.y);

  for (const m of s.missiles) {
    if (!m.alive && m.t < 0.98) continue;
    const pts: { x: number; y: number }[] = [];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const tt = (i / steps) * Math.min(1, m.t);
      const p = lerpArc(m.from, m.to, tt);
      pts.push(project(p.lon, p.lat, w, h));
    }
    const color = m.side === "usa" ? "232,184,74" : "196,75,60";
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = `rgba(${color},0.25)`;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = `rgba(${color},0.95)`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    const head = pts[pts.length - 1]!;
    ctx.fillStyle = "#ffe29a";
    ctx.shadowColor = "#ffe29a";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (const b of s.bursts) {
    const p = project(b.lon, b.lat, w, h);
    const k = b.age / b.maxAge;
    ctx.strokeStyle = `rgba(255,226,154,${1 - k})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8 + k * 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(196,75,60,${0.45 * (1 - k)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14 + k * 22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = `${w < 520 ? 9 : 11}px 'Share Tech Mono', monospace`;
  for (const city of s.cities) {
    const p = project(city.lon, city.lat, w, h);
    const alive = city.alive;
    ctx.fillStyle = alive
      ? city.side === "usa"
        ? "#ffe29a"
        : "#e07060"
      : "rgba(232,184,74,0.25)";
    ctx.strokeStyle = alive ? "#070604" : "rgba(232,184,74,0.3)";
    ctx.lineWidth = 1;
    ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
    ctx.strokeRect(p.x - 4, p.y - 4, 8, 8);
    if (!alive) {
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y - 6);
      ctx.lineTo(p.x + 6, p.y + 6);
      ctx.moveTo(p.x + 6, p.y - 6);
      ctx.lineTo(p.x - 6, p.y + 6);
      ctx.strokeStyle = "#c44b3c";
      ctx.stroke();
    }
    ctx.fillStyle = alive ? "#ffe29a" : "rgba(232,184,74,0.35)";
    ctx.fillText(city.name, p.x + 8, p.y + 4);
  }

  for (const u of s.units) {
    if (u.destroyed) continue;
    const p = project(u.lon, u.lat, w, h);
    const selected = s.selectedUnitId === u.id;
    ctx.fillStyle = selected ? "#fff4c4" : u.side === "usa" ? "#e8b84a" : "#c44b3c";
    ctx.strokeStyle = selected ? "#fff4c4" : "rgba(7,6,4,0.8)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (u.kind === "silo") {
      ctx.moveTo(p.x, p.y - 9);
      ctx.lineTo(p.x + 8, p.y + 6);
      ctx.lineTo(p.x - 8, p.y + 6);
      ctx.closePath();
    } else if (u.kind === "sub") {
      ctx.ellipse(p.x, p.y, 10, 4.5, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(p.x - 8, p.y + 5);
      ctx.lineTo(p.x, p.y - 8);
      ctx.lineTo(p.x + 8, p.y + 5);
      ctx.lineTo(p.x, p.y + 1);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    if (selected) {
      ctx.strokeStyle = "#ffe29a";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(p.x - 14, p.y - 14, 28, 28);
    }
  }

  ctx.restore();
}

export function SidePicker({
  onPick,
  onBack,
}: {
  onPick: (side: Side) => void;
  onBack: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-center gap-4 px-5 py-6">
      <p className="phosphor-hot text-sm tracking-wide">IDENTIFY YOUR SIDE</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onPick("usa")}
          className={cn(
            "min-h-16 border border-phosphor/40 px-4 py-4 text-left text-phosphor",
            "hover:border-phosphor hover:bg-phosphor/10",
          )}
        >
          <span className="block text-xs text-phosphor-dim">1</span>
          UNITED STATES
        </button>
        <button
          type="button"
          onClick={() => onPick("ussr")}
          className={cn(
            "min-h-16 border border-alert/50 px-4 py-4 text-left text-phosphor",
            "hover:border-alert hover:bg-alert/10",
          )}
        >
          <span className="block text-xs text-phosphor-dim">2</span>
          SOVIET UNION
        </button>
      </div>
      <button
        type="button"
        onClick={onBack}
        className="self-start text-xs tracking-wide text-phosphor-dim hover:text-phosphor"
      >
        RETURN
      </button>
    </div>
  );
}
