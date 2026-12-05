import type { VoiceClip } from "./audio";
import {
  CITIES,
  DEFAULT_UNITS,
  enemyOf,
  haversine,
  inOwnTerritory,
  type Side,
  type UnitKind,
} from "./world";

export type WarPhase = "brief" | "deploy" | "defcon" | "engage" | "over";

export type LiveCity = {
  id: string;
  name: string;
  side: Side;
  lon: number;
  lat: number;
  popM: number;
  alive: boolean;
};

export type LiveUnit = {
  id: string;
  side: Side;
  kind: UnitKind;
  lon: number;
  lat: number;
  missiles: number;
  destroyed: boolean;
};

export type Missile = {
  id: string;
  side: Side;
  from: { lon: number; lat: number };
  to: { lon: number; lat: number };
  targetCityId: string;
  t: number;
  speed: number;
  alive: boolean;
};

export type Burst = {
  id: string;
  lon: number;
  lat: number;
  age: number;
  maxAge: number;
};

export type WarState = {
  player: Side;
  phase: WarPhase;
  defcon: 5 | 4 | 3 | 2 | 1;
  cities: LiveCity[];
  units: LiveUnit[];
  missiles: Missile[];
  bursts: Burst[];
  selectedUnitId: string | null;
  casualties: { usa: number; ussr: number };
  elapsed: number;
  phaseTime: number;
  woprNext: number;
  playerLaunched: boolean;
  woprLaunched: boolean;
  shake: number;
  log: string[];
  caption: string;
  voice: VoiceClip | null;
  voiceSeq: number;
  outcome: "none" | "restraint" | "pyrrhic";
};

let seq = 1;
const nid = (p: string) => `${p}-${seq++}`;

export function createWar(player: Side): WarState {
  return {
    player,
    phase: "deploy",
    defcon: 5,
    cities: CITIES.map((c) => ({ ...c, alive: true })),
    units: DEFAULT_UNITS.map((u) => ({ ...u, destroyed: false })),
    missiles: [],
    bursts: [],
    selectedUnitId: null,
    casualties: { usa: 0, ussr: 0 },
    elapsed: 0,
    phaseTime: 0,
    woprNext: 0,
    playerLaunched: false,
    woprLaunched: false,
    shake: 0,
    log: [
      "FORCE DEPLOYMENT",
      "RELOCATE YOUR SILOS / SUBS / BOMBERS.",
      "PRESS READY WHEN SET.",
    ],
    caption: "FORCE DEPLOYMENT. RELOCATE YOUR ASSETS.",
    voice: null,
    voiceSeq: 0,
    outcome: "none",
  };
}

function pushLog(state: WarState, line: string) {
  state.log = [...state.log.slice(-8), line];
}

function say(state: WarState, voice: VoiceClip, caption: string) {
  state.voice = voice;
  state.voiceSeq += 1;
  state.caption = caption;
  pushLog(state, caption);
}

export function selectUnit(state: WarState, id: string | null): WarState {
  return { ...state, selectedUnitId: id };
}

export function moveSelectedUnit(state: WarState, lon: number, lat: number): WarState {
  if (state.phase !== "deploy" || !state.selectedUnitId) return state;
  const unit = state.units.find((u) => u.id === state.selectedUnitId);
  if (!unit || unit.side !== state.player) return state;
  if (!inOwnTerritory(state.player, lon, lat)) return state;
  return {
    ...state,
    units: state.units.map((u) =>
      u.id === unit.id ? { ...u, lon, lat } : u,
    ),
  };
}

export function markReady(state: WarState): WarState {
  if (state.phase !== "deploy") return state;
  const next: WarState = {
    ...state,
    phase: "defcon",
    phaseTime: 0,
    selectedUnitId: null,
  };
  say(next, "clock", "DEFCON CLOCK STARTED. AWAITING AUTHORIZATION.");
  return next;
}

export function launchAtCity(state: WarState, cityId: string): WarState {
  if (state.phase !== "engage") return state;
  const city = state.cities.find((c) => c.id === cityId);
  const unit = state.units.find((u) => u.id === state.selectedUnitId);
  if (!city || !city.alive || !unit || unit.destroyed) return state;
  if (unit.side !== state.player) return state;
  if (city.side === state.player) return state;
  if (unit.missiles <= 0) return state;
  return fire(state, unit.id, city.id, true);
}

function fire(state: WarState, unitId: string, cityId: string, fromPlayer: boolean): WarState {
  const unit = state.units.find((u) => u.id === unitId);
  const city = state.cities.find((c) => c.id === cityId);
  if (!unit || !city || unit.destroyed || !city.alive || unit.missiles <= 0) return state;
  const km = haversine(unit, city);
  const speed = unit.kind === "sub" ? 0.32 : unit.kind === "bomber" ? 0.24 : 0.4;
  const missile: Missile = {
    id: nid("m"),
    side: unit.side,
    from: { lon: unit.lon, lat: unit.lat },
    to: { lon: city.lon, lat: city.lat },
    targetCityId: city.id,
    t: 0,
    speed: speed * (9000 / Math.max(1600, km)),
    alive: true,
  };
  const next: WarState = {
    ...state,
    units: state.units.map((u) =>
      u.id === unit.id ? { ...u, missiles: u.missiles - 1 } : u,
    ),
    missiles: [...state.missiles, missile],
    selectedUnitId: fromPlayer ? state.selectedUnitId : state.selectedUnitId,
    playerLaunched: state.playerLaunched || fromPlayer,
    woprLaunched: state.woprLaunched || !fromPlayer,
  };
  const line = `${fromPlayer ? "LAUNCH" : "INCOMING"}  ${unit.kind.toUpperCase()} → ${city.name}`;
  if (fromPlayer && !state.playerLaunched) say(next, "launch", line);
  else if (!fromPlayer && !state.woprLaunched) say(next, "inbound", line);
  else {
    next.caption = line;
    pushLog(next, line);
  }
  return next;
}

function woprThink(state: WarState): WarState {
  const wopr = enemyOf(state.player);
  const targets = state.cities
    .filter((c) => c.side === state.player && c.alive)
    .sort((a, b) => b.popM - a.popM);
  const batteries = state.units.filter(
    (u) => u.side === wopr && !u.destroyed && u.missiles > 0,
  );
  if (!targets.length || !batteries.length) return state;
  const city = targets[0]!;
  let best = batteries[0]!;
  let bestD = haversine(best, city);
  for (const u of batteries) {
    const d = haversine(u, city);
    if (d < bestD) {
      best = u;
      bestD = d;
    }
  }
  return fire(state, best.id, city.id, false);
}

function remainingMissiles(state: WarState, side: Side) {
  return state.units
    .filter((u) => u.side === side && !u.destroyed)
    .reduce((n, u) => n + u.missiles, 0);
}

function livingCities(state: WarState, side: Side) {
  return state.cities.filter((c) => c.side === side && c.alive).length;
}

function maybeOver(state: WarState): WarState {
  if (state.phase !== "engage") return state;
  const usaLeft = livingCities(state, "usa");
  const ussrLeft = livingCities(state, "ussr");
  const flights = state.missiles.some((m) => m.alive);
  const ammo =
    remainingMissiles(state, "usa") + remainingMissiles(state, "ussr");
  const bothBroken = usaLeft <= 2 && ussrLeft <= 2;
  const dry = !flights && ammo === 0;
  const timed = state.phaseTime > 55;
  if (!(bothBroken || dry || timed)) return state;
  const restraint = !state.playerLaunched;
  const outcome = restraint ? "restraint" : bothBroken ? "none" : "pyrrhic";
  const next: WarState = {
    ...state,
    phase: "over",
    selectedUnitId: null,
    outcome,
  };
  say(
    next,
    "strange",
    "A STRANGE GAME. THE ONLY WINNING MOVE IS NOT TO PLAY.",
  );
  pushLog(next, `USA ${state.casualties.usa.toFixed(1)}M   USSR ${state.casualties.ussr.toFixed(1)}M`);
  pushLog(next, "WINNER: NONE");
  return next;
}

export function stepWar(state: WarState, dt: number): WarState {
  if (state.phase === "over" || state.phase === "brief") {
    return { ...state, shake: Math.max(0, state.shake - dt * 8) };
  }

  let next: WarState = {
    ...state,
    elapsed: state.elapsed + dt,
    phaseTime: state.phaseTime + dt,
    shake: Math.max(0, state.shake - dt * 8),
    bursts: state.bursts
      .map((b) => ({ ...b, age: b.age + dt }))
      .filter((b) => b.age < b.maxAge),
    missiles: state.missiles.map((m) => ({ ...m })),
    cities: state.cities.map((c) => ({ ...c })),
    units: state.units.map((u) => ({ ...u })),
    casualties: { ...state.casualties },
  };

  if (next.phase === "deploy") {
    if (next.phaseTime > 20) return markReady(next);
    return next;
  }

  if (next.phase === "defcon") {
    const step = Math.min(5, 1 + Math.floor(next.phaseTime / 1.7));
    const defcon = (6 - step) as 5 | 4 | 3 | 2 | 1;
    if (defcon !== next.defcon) {
      next.defcon = defcon;
      const clip = (`d${defcon}` as VoiceClip);
      say(
        next,
        clip,
        defcon === 2
          ? "DEFCON 2. NEXT STEP TO NUCLEAR WAR."
          : defcon === 1
            ? "DEFCON 1. MAXIMUM READINESS."
            : `DEFCON ${defcon}`,
      );
    }
    if (next.defcon === 1 && next.phaseTime > 8.4) {
      next.phase = "engage";
      next.phaseTime = 0;
      next.woprNext = 4;
      say(next, "free", "DEFCON 1. WEAPONS FREE.");
    }
    return next;
  }

  let announcedZero = next.cities.some((c) => !c.alive);
  for (const m of next.missiles) {
    if (!m.alive) continue;
    m.t += m.speed * dt;
    if (m.t < 1) continue;
    m.alive = false;
    m.t = 1;
    const city = next.cities.find((c) => c.id === m.targetCityId);
    next.bursts = [
      ...next.bursts,
      { id: nid("x"), lon: m.to.lon, lat: m.to.lat, age: 0, maxAge: 1.4 },
    ];
    next.shake = Math.max(next.shake, 10);
    if (city && city.alive) {
      city.alive = false;
      const killed = city.popM * (0.82 + Math.random() * 0.16);
      next.casualties[city.side] += killed;
      const line = `GROUND ZERO  ${city.name}  ${killed.toFixed(1)}M`;
      if (!announcedZero) {
        announcedZero = true;
        say(next, "zero", line);
      } else {
        next.caption = line;
        pushLog(next, line);
      }
    }
  }

  next.missiles = next.missiles.filter((m) => m.alive || m.t > 0.98);

  const shouldWopr =
    next.woprLaunched || next.playerLaunched || next.phaseTime > 4.5;
  if (shouldWopr) {
    next.woprNext -= dt;
    if (next.woprNext <= 0) {
      const before = next.missiles.length;
      next = woprThink(next);
      next.woprNext = next.missiles.length > before ? 2.1 : 4;
    }
  }

  return maybeOver(next);
}

export function totals(state: WarState) {
  return {
    usaDead: state.casualties.usa,
    ussrDead: state.casualties.ussr,
    usaCities: livingCities(state, "usa"),
    ussrCities: livingCities(state, "ussr"),
    playerAmmo: remainingMissiles(state, state.player),
  };
}
