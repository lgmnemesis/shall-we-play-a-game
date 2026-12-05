type Bus = {
  ctx: AudioContext;
  master: GainNode;
  sfx: GainNode;
  voice: GainNode;
  music: GainNode;
};

let bus: Bus | null = null;
let muted = false;
let humNodes: { osc: OscillatorNode; g: GainNode }[] = [];
let klaxonTimer: number | null = null;
let voiceSource: AudioBufferSourceNode | null = null;

export type VoiceClip =
  | "clock"
  | "d5"
  | "d4"
  | "d3"
  | "d2"
  | "d1"
  | "free"
  | "launch"
  | "inbound"
  | "zero"
  | "strange"
  | "none"
  | "simple"
  | "yourmove"
  | "iwin"
  | "youwin"
  | "again"
  | "shall";

const VOICE_SRC: Record<VoiceClip, string> = {
  clock: "/joshua/voice/clock.mp3?v=wopr2",
  d5: "/joshua/voice/d5.mp3?v=wopr2",
  d4: "/joshua/voice/d4.mp3?v=wopr2",
  d3: "/joshua/voice/d3.mp3?v=wopr2",
  d2: "/joshua/voice/d2.mp3?v=wopr2",
  d1: "/joshua/voice/d1.mp3?v=wopr2",
  free: "/joshua/voice/free.mp3?v=wopr2",
  launch: "/joshua/voice/launch.mp3?v=wopr2",
  inbound: "/joshua/voice/inbound.mp3?v=wopr2",
  zero: "/joshua/voice/zero.mp3?v=wopr2",
  strange: "/joshua/voice/strange.mp3?v=wopr2",
  none: "/joshua/voice/none.mp3?v=wopr2",
  simple: "/joshua/voice/simple.mp3?v=wopr2",
  yourmove: "/joshua/voice/yourmove.mp3?v=wopr2",
  iwin: "/joshua/voice/iwin.mp3?v=wopr2",
  youwin: "/joshua/voice/youwin.mp3?v=wopr2",
  again: "/joshua/voice/again.mp3?v=wopr2",
  shall: "/joshua/voice/shall.mp3?v=wopr2",
};

const CLIP_TEXT: Record<VoiceClip, string> = {
  clock: "Defcon clock started. Awaiting authorization.",
  d5: "Defcon five.",
  d4: "Defcon four.",
  d3: "Defcon three.",
  d2: "Defcon two. Next step to nuclear war.",
  d1: "Defcon one. Maximum readiness.",
  free: "Weapons free.",
  launch: "Launch detected.",
  inbound: "Inbound. Tracking.",
  zero: "Ground zero confirmed.",
  strange: "A strange game. The only winning move is not to play.",
  none: "Winner: none.",
  simple: "A simple game. You are X.",
  yourmove: "Your move.",
  iwin: "I win. Shall we play a game?",
  youwin: "You win. Unexpected.",
  again: "Again. You are X.",
  shall: "Shall we play a game?",
};

const LINE_TO_CLIP: { test: RegExp; clip: VoiceClip }[] = [
  { test: /strange game|winning move|not to play/, clip: "strange" },
  { test: /simple game|you are x/, clip: "simple" },
  { test: /your move/, clip: "yourmove" },
  { test: /i win|joshua wins/, clip: "iwin" },
  { test: /you win|unexpected/, clip: "youwin" },
  { test: /^again/, clip: "again" },
  { test: /shall we play/, clip: "shall" },
  { test: /winner:\s*none/, clip: "none" },
  { test: /defcon clock|awaiting authorization/, clip: "clock" },
  { test: /weapons free/, clip: "free" },
  { test: /launch detected|^launch\b/, clip: "launch" },
  { test: /inbound|incoming/, clip: "inbound" },
  { test: /ground zero/, clip: "zero" },
  { test: /defcon 5|defcon five/, clip: "d5" },
  { test: /defcon 4|defcon four/, clip: "d4" },
  { test: /defcon 3|defcon three/, clip: "d3" },
  { test: /defcon 2|defcon two/, clip: "d2" },
  { test: /defcon 1|defcon one/, clip: "d1" },
];

export function clipText(clip: VoiceClip) {
  return CLIP_TEXT[clip];
}

const voiceBuffers = new Map<VoiceClip, AudioBuffer>();
let voiceLoad: Promise<void> | null = null;

function getBus(): Bus | null {
  if (typeof window === "undefined") return null;
  if (bus) return bus;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx({ latencyHint: "interactive" });
  const master = ctx.createGain();
  const sfx = ctx.createGain();
  const voice = ctx.createGain();
  const music = ctx.createGain();
  master.gain.value = 0.72;
  sfx.gain.value = 0.7;
  voice.gain.value = 1.25;
  music.gain.value = 0.2;
  sfx.connect(master);
  music.connect(master);
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 180;
  hp.Q.value = 0.7;
  const mid = ctx.createBiquadFilter();
  mid.type = "peaking";
  mid.frequency.value = 980;
  mid.Q.value = 1.1;
  mid.gain.value = 5;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 4300;
  lp.Q.value = 0.8;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 8;
  comp.attack.value = 0.004;
  comp.release.value = 0.08;
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(257);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / 128) - 1;
    curve[i] = Math.tanh(x * 1.55) * 0.94;
  }
  shaper.curve = curve;
  voice.connect(hp);
  hp.connect(mid);
  mid.connect(lp);
  lp.connect(shaper);
  shaper.connect(comp);
  comp.connect(master);
  master.connect(ctx.destination);
  bus = { ctx, master, sfx, voice, music };
  return bus;
}

export function unlockAudio() {
  const b = getBus();
  if (!b) return;
  if (b.ctx.state === "suspended") void b.ctx.resume();
  void preloadVoices();
}

export function setMuted(next: boolean) {
  muted = next;
  const b = getBus();
  if (b) b.master.gain.setTargetAtTime(next ? 0 : 0.72, b.ctx.currentTime, 0.02);
  if (next) stopVoice();
}

export function isMuted() {
  return muted;
}

export function preloadVoices() {
  if (voiceLoad) return voiceLoad;
  const b = getBus();
  if (!b) return Promise.resolve();
  voiceLoad = Promise.all(
    (Object.keys(VOICE_SRC) as VoiceClip[]).map(async (id) => {
      try {
        const res = await fetch(VOICE_SRC[id]);
        if (!res.ok) return;
        const raw = await res.arrayBuffer();
        const buf = await b.ctx.decodeAudioData(raw.slice(0));
        voiceBuffers.set(id, buf);
      } catch {
        /* skip */
      }
    }),
  ).then(() => undefined);
  return voiceLoad;
}

function stopVoice() {
  if (voiceSource) {
    try {
      voiceSource.stop();
    } catch {
      /* already ended */
    }
    voiceSource.disconnect();
    voiceSource = null;
  }
}

function playBuffer(buf: AudioBuffer) {
  const b = getBus();
  if (!b || muted) return;
  if (b.ctx.state === "suspended") void b.ctx.resume();
  stopVoice();
  const src = b.ctx.createBufferSource();
  src.buffer = buf;
  src.connect(b.voice);
  src.onended = () => {
    if (voiceSource === src) voiceSource = null;
  };
  voiceSource = src;
  src.start();
}

export function speak(clip: VoiceClip, fallback?: string) {
  const b = getBus();
  if (!b || muted) return;
  if (b.ctx.state === "suspended") void b.ctx.resume();
  const ready = voiceBuffers.get(clip);
  if (ready) {
    playBuffer(ready);
    return;
  }
  void preloadVoices().then(() => {
    const buf = voiceBuffers.get(clip);
    if (buf) playBuffer(buf);
  });
  void fallback;
}

export function sayLine(text: string) {
  const line = text.trim().toLowerCase();
  if (!line) return;
  const hit = LINE_TO_CLIP.find((row) => row.test.test(line));
  if (hit) {
    speak(hit.clip);
    return;
  }
}

function envGain(
  ctx: AudioContext,
  dest: AudioNode,
  start: number,
  peak: number,
  attack: number,
  release: number,
) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
  g.connect(dest);
  return g;
}

export function beep(
  kind: "key" | "boot" | "ok" | "alert" | "launch" | "boom" | "tick" | "klaxon" = "key",
) {
  const b = getBus();
  if (!b || muted) return;
  const { ctx, sfx } = b;
  if (ctx.state === "suspended") void ctx.resume();
  const t = ctx.currentTime;

  if (kind === "key") {
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(980 + Math.random() * 80, t);
    const g = envGain(ctx, sfx, t, 0.035, 0.004, 0.04);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.05);
    return;
  }

  if (kind === "tick") {
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(440, t);
    const g = envGain(ctx, sfx, t, 0.05, 0.004, 0.06);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.07);
    return;
  }

  if (kind === "boot") {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(720, t + 0.28);
    const g = envGain(ctx, sfx, t, 0.08, 0.02, 0.3);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.34);
    return;
  }

  if (kind === "ok") {
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(780, t + 0.12);
    const g = envGain(ctx, sfx, t, 0.07, 0.01, 0.16);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.18);
    return;
  }

  if (kind === "alert" || kind === "klaxon") {
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(620, t);
    o.frequency.setValueAtTime(380, t + 0.11);
    o.frequency.setValueAtTime(620, t + 0.22);
    o.frequency.setValueAtTime(380, t + 0.33);
    const g = envGain(ctx, sfx, t, 0.11, 0.01, 0.42);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.48);
    return;
  }

  if (kind === "launch") {
    const rumble = ctx.createOscillator();
    rumble.type = "sawtooth";
    rumble.frequency.setValueAtTime(90, t);
    rumble.frequency.exponentialRampToValueAtTime(38, t + 0.85);
    const rg = envGain(ctx, sfx, t, 0.14, 0.02, 0.85);
    rumble.connect(rg);
    rumble.start(t);
    rumble.stop(t + 0.9);
    const hiss = ctx.createOscillator();
    hiss.type = "triangle";
    hiss.frequency.setValueAtTime(420, t);
    hiss.frequency.exponentialRampToValueAtTime(140, t + 0.4);
    const hg = envGain(ctx, sfx, t, 0.05, 0.01, 0.4);
    hiss.connect(hg);
    hiss.start(t);
    hiss.stop(t + 0.45);
    return;
  }

  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.85, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1400, t);
  filter.frequency.exponentialRampToValueAtTime(70, t + 0.6);
  const g = envGain(ctx, sfx, t, 0.34, 0.008, 0.7);
  noise.connect(filter);
  filter.connect(g);
  noise.start(t);
  noise.stop(t + 0.85);
  const thump = ctx.createOscillator();
  thump.type = "sine";
  thump.frequency.setValueAtTime(70, t);
  thump.frequency.exponentialRampToValueAtTime(28, t + 0.35);
  const tg = envGain(ctx, sfx, t, 0.22, 0.005, 0.4);
  thump.connect(tg);
  thump.start(t);
  thump.stop(t + 0.42);
}

export function startHum() {
  const b = getBus();
  if (!b || humNodes.length) return;
  if (b.ctx.state === "suspended") void b.ctx.resume();
  const tones = [52, 78, 156];
  humNodes = tones.map((hz, i) => {
    const osc = b.ctx.createOscillator();
    osc.type = i === 2 ? "triangle" : "sine";
    osc.frequency.value = hz;
    const g = b.ctx.createGain();
    g.gain.value = i === 0 ? 0.045 : i === 1 ? 0.02 : 0.01;
    osc.connect(g);
    g.connect(b.music);
    osc.start();
    return { osc, g };
  });
}

export function stopHum() {
  for (const n of humNodes) {
    try {
      n.osc.stop();
    } catch {
      /* already stopped */
    }
    n.osc.disconnect();
    n.g.disconnect();
  }
  humNodes = [];
}

export function startKlaxonLoop() {
  if (klaxonTimer != null) return;
  beep("klaxon");
  klaxonTimer = window.setInterval(() => beep("klaxon"), 2200);
}

export function stopKlaxonLoop() {
  if (klaxonTimer == null) return;
  window.clearInterval(klaxonTimer);
  klaxonTimer = null;
}

if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    const b = getBus();
    if (b && document.visibilityState === "visible" && b.ctx.state === "suspended") {
      void b.ctx.resume();
    }
  });
}
