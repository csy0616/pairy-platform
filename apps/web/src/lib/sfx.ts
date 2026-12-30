"use client";

// 기계 소리 (파일 없이 바로 만듦). 화면을 한 번 만진 뒤에만 소리가 남 - 브라우저 정책
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio() {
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

export const sfx = {
  /** 찰칵: 미러가 올라가고 내려오는 두 번의 소리 + 스트로보 "펑" */
  shutter() {
    hiss(0, 0.05, 2600, 0.5);
    hiss(0.085, 0.07, 1500, 0.4);
    hiss(0, 0.22, 380, 0.35, "lowpass");
  },
  /** 스트로보가 다시 차오르는 소리 */
  charge: () => tone(0.25, 0.9, 1400, 5200, 0.012),
  /** 롤러가 종이를 밀어내는 소리 */
  printer(seconds: number) {
    for (let t = 0; t < seconds; t += 0.13) {
      hiss(t, 0.09, 900 + Math.random() * 500, 0.09);
      tone(t, 0.08, 96, 88, 0.05, "square");
    }
  },
  pen: (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.11 + Math.random() * 0.05) hiss(t, 0.08, 4200 + Math.random() * 1600, 0.035);
  },
  /** 탁: 사진 · 카드가 제자리에 붙는 소리 */
  snap() {
    hiss(0, 0.035, 3200, 0.4);
    tone(0, 0.07, 420, 150, 0.16);
  },
  /** 사락: 종이 넘기는 소리 */
  page() {
    hiss(0, 0.16, 2400, 0.07);
    hiss(0.12, 0.26, 1500, 0.09);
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
    tone(0, 0.5, 1046, 1046, 0.08);
    tone(0.09, 0.6, 1568, 1568, 0.07);
  },
};

export const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
