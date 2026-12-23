"use client";

// 효과음은 장면이 있는 순간에만: 찍기 · 출력 · 도장 · 종이 넘김 · 맞대기. 단추를 누르거나 꾸밀 때는 소리 없음
// 기계 소리 (파일 없이 바로 만듦). 화면을 한 번 만진 뒤에만 소리가 남 - 브라우저 정책
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

const KEY = "pairy-sound";
let on: boolean | null = null;
const readOn = () => {
  if (on !== null) return on;
  try {
    on = localStorage.getItem(KEY) !== "off";
  } catch {
    on = true;
  }
  return on;
};
const watchers = new Set<() => void>();
/** 효과음 켜고 끄기 (이 기기에만 저장) */
export const sound = {
  get: readOn,
  set(v: boolean) {
    on = v;
    try {
      localStorage.setItem(KEY, v ? "on" : "off");
    } catch {
      /* 이번만 */
    }
    watchers.forEach((f) => f());
  },
  watch(f: () => void) {
    watchers.add(f);
    return () => void watchers.delete(f);
  },
};

function audio() {
  if (!readOn()) return null;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new Ctx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch {
    return null;
  }
}

/** 잡음 한 토막: 셔터 · 종이 · 도장처럼 음이 없는 소리 */
function hiss(at: number, len: number, freq: number, gain: number, type: BiquadFilterType = "bandpass") {
  const c = audio();
  if (!c || !noise) return;
  const s = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  s.buffer = noise;
  f.type = type;
  f.frequency.value = freq;
  const t = c.currentTime + at;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  s.connect(f).connect(g).connect(c.destination);
  s.start(t, Math.random() * 0.5, len + 0.02);
}

function tone(at: number, len: number, from: number, to: number, gain: number, type: OscillatorType = "sine") {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const t = c.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0008, t);
  g.gain.linearRampToValueAtTime(gain, t + Math.min(0.03, len / 4));
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}

/** 유리 종 한 번: 배음이 조금씩 어긋나서 맑게 울림 */
function bell(at: number, hz: number, gain: number, len = 0.7) {
  tone(at, len, hz, hz, gain);
  tone(at, len * 0.55, hz * 2.76, hz * 2.76, gain * 0.32);
  tone(at, len * 0.3, hz * 5.4, hz * 5.4, gain * 0.14);
}

// 녹음한 소리 (public/sounds). 처음 쓸 때 받아 두고, 받기 전에는 아래의 만든 소리로 대신함
const CLIPS = { ding: 0.6, page1: 0.42, page2: 0.42, page3: 0.42 } as const;
type Clip = keyof typeof CLIPS;
const clips = new Map<Clip, AudioBuffer | "loading">();
/** 틀었으면 true */
function clip(id: Clip, rate = 1) {
  const c = audio();
  if (!c) return true; // 꺼져 있거나 소리를 못 내는 기기
  const buf = clips.get(id);
  if (!buf) preload(id);
  if (!buf || buf === "loading") return false;
  const s = c.createBufferSource();
  const g = c.createGain();
  s.buffer = buf;
  s.playbackRate.value = rate;
  g.gain.value = CLIPS[id];
  s.connect(g).connect(c.destination);
  s.start();
  return true;
}
/** 처음 화면을 만졌을 때 미리 받아 둠 */
export function warmSounds() {
  if (audio()) (Object.keys(CLIPS) as Clip[]).forEach((id) => clips.has(id) || preload(id));
}
function preload(id: Clip) {
  const c = audio();
  if (!c) return;
  clips.set(id, "loading");
  fetch(`/sounds/${id}.mp3`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then((b) => c.decodeAudioData(b))
    .then((b) => clips.set(id, b))
    .catch(() => clips.delete(id));
}

let turns = 0;
export const sfx = {
  /** 찍기 전 3 · 2 · 1. 마지막은 한 음 높게 */
  count: (left: number) => bell(0, left === 1 ? 1568 : 1047, 0.09, 0.32),
  /** 슥슥: 펜으로 동그라미 */
  scribble(seconds: number) {
    for (let t = 0; t < seconds; t += 0.035) hiss(t, 0.05, 2600 + Math.sin(t * 9) * 1100, 0.05 + Math.random() * 0.02);
  },
  /** 찰칵: 미러가 올라가고 내려오는 두 번의 소리 + 스트로보 "펑" */
  shutter() {
    hiss(0, 0.05, 2600, 0.5);
    hiss(0.085, 0.07, 1500, 0.4);
    hiss(0, 0.22, 380, 0.35, "lowpass");
  },
  /** 롤러가 종이를 밀어내는 소리 */
  printer(seconds: number) {
    for (let t = 0; t < seconds; t += 0.13) {
      hiss(t, 0.09, 900 + Math.random() * 500, 0.09);
      tone(t, 0.08, 96, 88, 0.05, "square");
    }
  },
  /** 탁: 사진 · 카드가 제자리에 붙는 소리 */
  snap() {
    hiss(0, 0.035, 3200, 0.4);
    tone(0, 0.07, 420, 150, 0.16);
  },
  /** 사락: 종이 넘기는 소리 */
  page() {
    // 세 가지를 돌려 쓰고 빠르기도 조금씩 다르게. 못 받았으면 조용히 지나감
    turns = (turns + 1) % 3;
    clip((["page1", "page2", "page3"] as const)[turns], 0.94 + Math.random() * 0.12);
  },
  /** 쾅: 도장 */
  stamp() {
    tone(0, 0.24, 150, 42, 0.6);
    hiss(0, 0.09, 700, 0.5, "lowpass");
  },
  /** 우웅: 페어리끼리 울리는 낮은 소리 */
  hum() {
    tone(0, 0.7, 92, 118, 0.22);
    tone(0, 0.7, 184, 238, 0.08);
    tone(0.85, 0.75, 104, 148, 0.24);
    tone(0.85, 0.75, 208, 298, 0.09);
  },
  chime() {
    if (clip("ding")) return;
    tone(0, 0.5, 1046, 1046, 0.08);
    tone(0.09, 0.6, 1568, 1568, 0.07);
  },
};

export const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
