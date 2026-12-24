// 프레임 무늬: 그림 파일(public/backgrounds) 또는 canvas 에 직접 그린 무늬
//   직접 그리는 무늬는 크기가 달라도 굵기가 같게 폭 1000 을 기준으로 단위(u)를 잡음

import { drawCover, loadImage } from "@/lib/image";

type G = CanvasRenderingContext2D;
type Pattern = { label: string; ink: string } & ({ src: string } | { draw: (g: G, w: number, h: number, u: number) => void });
const image = (label: string, ink: string, file: string) => ({ label, ink, src: `/backgrounds/${file}.webp` });

/** 같은 씨앗이면 항상 같은 무늬 (미리보기와 저장 이미지가 같게) */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fill = (g: G, w: number, h: number, c: string | CanvasGradient) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
function gradient(g: G, w: number, h: number, stops: string[], diagonal = false) {
  const gr = g.createLinearGradient(0, 0, diagonal ? w : 0, h);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
}
function dots(g: G, w: number, h: number, gap: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  for (let y = 0, row = 0; y <= h + gap; y += gap / 2, row++)
    for (let x = row % 2 ? gap / 2 : 0; x <= w + gap; x += gap) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, Math.PI * 2);
    }
  g.fill();
}
/** 파스텔 체크: 겹친 띠가 진해지고 흰 줄이 지나가는 부드러운 천 느낌 */
function softPlaid(g: G, w: number, h: number, u: number, base: string, band: string) {
  fill(g, w, h, base);
  const s = 250 * u;
  const lines = (color: string, alpha: number, list: [number, number][]) => {
    g.globalAlpha = alpha;
    g.fillStyle = color;
    for (const [at, size] of list) {
      for (let x = at * s - s; x < w; x += s) g.fillRect(x, 0, size * s, h);
      for (let y = at * s - s; y < h; y += s) g.fillRect(0, y, w, size * s);
    }
  };
  lines(band, 0.42, [[0.05, 0.38]]);
  lines(band, 0.55, [[0.12, 0.05], [0.31, 0.05]]);
  lines("#FFFFFF", 0.75, [[0.56, 0.05], [0.65, 0.025], [0.84, 0.05]]);
  g.globalAlpha = 1;
}

/** 수업 시간에 끄적인 연습장: 파란 줄 · 빨간 여백선 · 구멍, 가장자리에는 볼펜 낙서 (가운데는 사람 자리라 비움) */
function notebook(g: G, w: number, h: number, u: number) {
  const r = rng(27);
  fill(g, w, h, gradient(g, w, h, ["#FFFEFA", "#F7F4EC"], true));
  // 뒷장이 비치는 얼룩과 접힌 자국
  for (let i = 0; i < 26; i++) {
    const [x, y, s] = [r() * w, r() * h, (60 + r() * 150) * u];
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, "rgba(120,104,84,.035)");
    gr.addColorStop(1, "rgba(120,104,84,0)");
    g.fillStyle = gr;
    g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  g.lineCap = g.lineJoin = "round";
  g.lineWidth = 2.6 * u;
  g.strokeStyle = "rgba(92,146,214,.62)";
  for (let y = 118 * u; y < h; y += 62 * u) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y + 1.5 * u);
    g.stroke();
  }
  g.strokeStyle = "rgba(232,86,110,.7)";
  for (const x of [128, 138]) {
    g.beginPath();
    g.moveTo(x * u, 0);
    g.lineTo(x * u, h);
    g.stroke();
  }
  for (let y = 88 * u; y < h; y += 236 * u) {
    const x = 58 * u;
    g.fillStyle = "#CFC8C2";
    g.beginPath();
    g.arc(x, y, 21 * u, 0, 7);
    g.fill();
    const hole = g.createRadialGradient(x + 3 * u, y + 5 * u, 8 * u, x, y, 21 * u);
    hole.addColorStop(0, "rgba(255,255,255,.35)");
    hole.addColorStop(1, "rgba(50,34,44,.38)");
    g.fillStyle = hole;
    g.fill();
  }
  // 볼펜 낙서: 두 번씩 겹쳐 그어 손으로 그린 것처럼
  const pen = (x: number, y: number, k: number, turn: number, color: string, lines: number[][]) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.strokeStyle = color;
    for (let pass = 0; pass < 2; pass++) {
      g.lineWidth = (pass ? 2.4 : 4) * u;
      g.globalAlpha = pass ? 0.55 : 0.85;
      for (const l of lines) {
        g.beginPath();
        const at = (i: number) => [(l[i] + (r() - 0.5) * 3) * k * u, (l[i + 1] + (r() - 0.5) * 3) * k * u] as const;
        g.moveTo(...at(0));
        for (let i = 2; i < l.length - 2; i += 2) {
          const [a, b] = [at(i), at(i + 2)];
          g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        }
        g.lineTo(...at(l.length - 2));
        g.stroke();
      }
    }
    g.restore();
  };
  const ring = (cx: number, cy: number, a: number, from = 0, to = 6.7) => Array.from({ length: 15 }, (_, i) => from + ((to - from) * i) / 14).flatMap((t) => [cx + Math.cos(t) * a, cy + Math.sin(t) * a]);
  const heart = Array.from({ length: 23 }, (_, i) => (i / 21) * Math.PI * 2).flatMap((t) => [16 * Math.sin(t) ** 3 * 2.4, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 2.4]);
  const star = [0, 2, 4, 1, 3, 0].flatMap((i) => [Math.sin((i * Math.PI * 2) / 5) * 42, -Math.cos((i * Math.PI * 2) / 5) * 42]);
  const straight = (l: number[]) => Array.from({ length: l.length / 2 - 1 }, (_, i) => [l[i * 2], l[i * 2 + 1], (l[i * 2] + l[i * 2 + 2]) / 2, (l[i * 2 + 1] + l[i * 2 + 3]) / 2, l[i * 2 + 2], l[i * 2 + 3]]);
  const [blue, red, black, pink] = ["#2F55B8", "#DE3B5B", "#3A3740", "#F0559A"];
  pen(w - 118 * u, 104 * u, 1.05, 0.12, blue, [heart]);
  pen(w - 212 * u, 176 * u, 0.55, -0.3, pink, [heart]);
  pen(212 * u, 96 * u, 0.95, -0.1, black, [ring(0, 0, 40), ring(-14, -8, 3), ring(14, -8, 3), ring(0, 2, 20, 0.35, 2.8), [-34, -26, -46, -62, -16, -40], [34, -26, 46, -62, 16, -40]]);
  pen(330 * u, 74 * u, 0.6, 0.2, red, straight(star));
  // 틱택토
  pen(w - 122 * u, h - 128 * u, 0.95, -0.06, black, [[-22, -62, -20, 0, -22, 62], [22, -62, 21, 0, 23, 62], [-62, -21, 0, -20, 62, -22], [-62, 21, 0, 22, 62, 20]]);
  pen(w - 122 * u, h - 128 * u, 0.95, -0.06, red, [[-54, -54, -42, -42, -30, -30], [-30, -54, -42, -42, -54, -30], [-13, -13, 0, 0, 13, 13], [13, -13, 0, 0, -13, 13], [31, 31, 43, 43, 55, 55], [55, 31, 43, 43, 31, 55]]);
  pen(w - 122 * u, h - 128 * u, 0.95, -0.06, blue, [ring(42, -42, 12), ring(-42, 42, 12), ring(42, 0, 12)]);
  // 졸다가 쓴 글씨처럼 흐르는 줄과 별
  pen(236 * u, h - 92 * u, 1, 0, blue, [Array.from({ length: 34 }, (_, i) => [i * 6 - 40, Math.sin(i * 1.25) * (22 - i * 0.55)]).flat()]);
  pen(212 * u, h - 186 * u, 0.62, -0.25, pink, straight(star));
  const mid = h * 0.52;
  pen(w - 52 * u, mid, 0.55, 0.3, red, straight(star));
  pen(196 * u, mid + 40 * u, 0.5, -0.4, blue, [[-30, -26, 0, -28, 28, -26], [28, -26, 0, 0, -28, 26], [-28, 26, 0, 25, 30, 26]]);
  pen(236 * u, mid - 18 * u, 0.34, -0.4, blue, [[-30, -26, 0, -28, 28, -26], [28, -26, 0, 0, -28, 26], [-28, 26, 0, 25, 30, 26]]);
}

const flat = (label: string, color: string, ink = "#1F1A22") => ({ label, ink, draw: (g: G, w: number, h: number) => fill(g, w, h, color) });
const stripes = (g: G, w: number, h: number, step: number, a: string, b: string, line?: string) => {
  fill(g, w, h, a);
  for (let x = 0; x < w; x += step * 2) {
    g.fillStyle = b;
    g.fillRect(x, 0, step, h);
    if (line) {
      g.fillStyle = line;
      g.fillRect(x - step * 0.12, 0, step * 0.05, h);
      g.fillRect(x + step * 1.07, 0, step * 0.05, h);
    }
  }
};
/** 깅엄: 두 방향 띠가 겹친 칸이 진함 */
const gingham = (g: G, w: number, h: number, s: number, c: string) => {
  fill(g, w, h, "#FFFFFF");
  g.fillStyle = c;
  g.globalAlpha = 0.5;
  for (let x = 0; x < w; x += s * 2) g.fillRect(x, 0, s, h);
  for (let y = 0; y < h; y += s * 2) g.fillRect(0, y, w, s);
  g.globalAlpha = 1;
};

export const PATTERNS = {
  softpink: { label: "핑크 체크천", ink: "#B03A68", draw: (g, w, h, u) => softPlaid(g, w, h, u, "#FFEFF4", "#F7BFD0") },
  softlav: { label: "라벤더 체크천", ink: "#5A3F8C", draw: (g, w, h, u) => softPlaid(g, w, h, u, "#F6F0FF", "#D3C1F3") },
  softblue: { label: "하늘 체크천", ink: "#2D5E8C", draw: (g, w, h, u) => softPlaid(g, w, h, u, "#EFF8FF", "#B5D9F5") },
  glitterblue: image("민트 글리터", "#07616C", "glitterblue"),
  glitterpink: image("핑크 글리터", "#8A1550", "glitterpink"),
  cubicblack: image("블랙 큐빅", "#FFFFFF", "cubicblack"),
  hibiscus: image("히비스커스", "#8A1550", "hibiscus"),
  crystal: image("크리스털 하트", "#8A1550", "crystal"),
  pearl: image("진주 리본", "#8A1550", "pearl"),
  leopard: image("핑크 레오파드", "#6B1236", "leopard"),
  pinkbubble: image("핑크 버블", "#9A2A6C", "pinkbubble"),
  lavbubble: image("라벤더 버블", "#5A3F8C", "lavbubble"),
  aurora: image("오로라", "#1F5C8C", "aurora"),
  plaid: image("타탄 체크", "#3A1226", "plaid"),
  pinkzebra: image("핑크 지브라", "#8A1550", "pinkzebra"),
  zebra: image("블랙 지브라", "#141014", "zebra"),
  white: flat("화이트", "#FFFFFF"),
  black: flat("블랙", "#141214", "#FFFFFF"),
  cream: flat("크림", "#F6F0E4"),
  grey: flat("그레이", "#C9C8CC"),
  babypink: flat("베이비 핑크", "#F9D3DF", "#6B1236"),
  hotpink: flat("핫핑크", "#E23A86", "#FFFFFF"),
  sky: flat("하늘", "#BFDDF6", "#1B3A66"),
  cobalt: flat("코발트", "#2B58C8", "#FFFFFF"),
  navy: flat("네이비", "#16213F", "#FFFFFF"),
  leopink: image("글리터 레오파드", "#6B0F3A", "leopink"),
  leoblue: image("블루 레오파드", "#0D2A5E", "leoblue"),
  quiltpink: image("핑크 누빔", "#8A2A50", "quiltpink"),
  quiltblue: image("블루 누빔", "#1B3A66", "quiltblue"),
  steel: image("크롬", "#1F1A22", "steel"),
  glitblack: image("블랙 글리터", "#FFFFFF", "glitblack"),
  glitsilver: image("실버 글리터", "#1F1A22", "glitsilver"),
  glitroyal: image("로열 글리터", "#FFFFFF", "glitroyal"),
  bluegingham: { label: "블루 깅엄", ink: "#1B3A66", draw: (g, w, h, u) => gingham(g, w, h, 42 * u, "#7DB1EA") },
  pinkgingham: { label: "핑크 깅엄", ink: "#8A2A50", draw: (g, w, h, u) => gingham(g, w, h, 42 * u, "#F48FB4") },
  bluestripe: { label: "파자마", ink: "#1B3A66", draw: (g, w, h, u) => stripes(g, w, h, 38 * u, "#FFFFFF", "#C4DDF6", "#7DA9DC") },
  pinkstripe: { label: "캔디 스트라이프", ink: "#8A2A50", draw: (g, w, h, u) => stripes(g, w, h, 38 * u, "#FFF6F9", "#F8C4D5", "#EE8FAF") },
  bluedot: {
    label: "블루 도트",
    ink: "#1B3A66",
    draw: (g, w, h, u) => {
      fill(g, w, h, "#A9CDF2");
      dots(g, w, h, 70 * u, 9 * u, "#FFFFFF");
    },
  },
  blackdot: {
    label: "블랙 도트",
    ink: "#FFFFFF",
    draw: (g, w, h, u) => {
      fill(g, w, h, "#1B181C");
      dots(g, w, h, 62 * u, 8 * u, "#FFFFFF");
    },
  },
  chocodot: {
    label: "초코 도트",
    ink: "#FFFFFF",
    draw: (g, w, h, u) => {
      fill(g, w, h, "#423231");
      dots(g, w, h, 74 * u, 5.5 * u, "#FBEFF0");
    },
  },
  rosedot: {
    label: "로즈 도트",
    ink: "#5A3E42",
    draw: (g, w, h, u) => {
      fill(g, w, h, "#FBE3EA");
      dots(g, w, h, 96 * u, 9 * u, "#5A3E42");
    },
  },
  mintdot: {
    label: "민트 도트",
    ink: "#5A3A36",
    draw: (g, w, h, u) => {
      fill(g, w, h, gradient(g, w, h, ["#D3F6F2", "#F3FFFD"]));
      dots(g, w, h, 34 * u, 3.4 * u, "#5A3A36");
    },
  },
  pinkcheck: {
    label: "파스텔 체크",
    ink: "#A02860",
    draw: (g, w, h, u) => {
      fill(g, w, h, "#FFFFFF");
      const s = 34 * u;
      g.fillStyle = "rgba(255,160,205,0.42)";
      for (let x = 0; x < w; x += s * 2) g.fillRect(x, 0, s, h);
      for (let y = 0; y < h; y += s * 2) g.fillRect(0, y, w, s);
    },
  },
  starnight: {
    label: "별밤",
    ink: "#FFFFFF",
    draw: (g, w, h, u) => {
      fill(g, w, h, gradient(g, w, h, ["#0B0C1E", "#251F4D"]));
      const r = rng(3);
      g.fillStyle = "#FFFFFF";
      for (let i = 0; i < Math.round((w * h) / (2600 * u * u)); i++) {
        g.globalAlpha = 0.25 + r() * 0.75;
        g.beginPath();
        g.arc(r() * w, r() * h, (0.8 + r() * 2.6) * u, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    },
  },
  angel: {
    label: "엔젤",
    ink: "#2D5E8C",
    draw: (g, w, h, u) => {
      fill(g, w, h, gradient(g, w, h, ["#CFEAF7", "#EEF8FE"]));
      dots(g, w, h, 30 * u, 5 * u, "#FFFFFF");
    },
  },
  piano: {
    label: "초코민트 피아노",
    ink: "#4A2C28",
    draw: (g, w, h, u) => {
      fill(g, w, h, "#D3F6F2");
      const kw = 38 * u;
      for (const x of [0, w - kw * 1.6]) {
        g.fillStyle = "#FFFFFF";
        g.fillRect(x, 0, kw * 1.6, h);
        for (let y = 0, i = 0; y < h; y += kw, i++) {
          g.fillStyle = "#D9CFCB";
          g.fillRect(x, y, kw * 1.6, 2 * u);
          if ([1, 2, 4, 5, 6].includes(i % 7)) {
            g.fillStyle = "#4A2C28";
            g.fillRect(x === 0 ? 0 : x + kw * 0.6, y - kw * 0.28, kw, kw * 0.56);
          }
        }
      }
    },
  },
  notebook: { label: "연습장", ink: "#2F55B8", draw: notebook },
} satisfies Record<string, Pattern>;

export type PatternId = keyof typeof PATTERNS;
export const PATTERN_IDS = Object.keys(PATTERNS) as PatternId[];
/** 고르는 화면에서 나누는 묶음. 여기 없는 무늬는 시험에서 잡힘 */
export const PATTERN_GROUPS: { id: string; label: string; items: PatternId[] }[] = [
  { id: "basic", label: "기본", items: ["white", "black", "cream", "grey", "babypink", "hotpink", "sky", "cobalt", "navy"] },
  { id: "blue", label: "블루", items: ["quiltblue", "leoblue", "bluegingham", "bluestripe", "bluedot", "glitroyal", "softblue", "aurora", "angel", "mintdot", "glitterblue", "piano"] },
  { id: "pink", label: "핑크", items: ["quiltpink", "leopink", "pinkgingham", "pinkstripe", "softpink", "crystal", "pearl", "pinkbubble", "glitterpink", "hibiscus", "leopard", "pinkzebra", "rosedot", "pinkcheck"] },
  { id: "y2k", label: "Y2K", items: ["notebook", "steel", "glitsilver", "glitblack", "cubicblack", "blackdot", "zebra", "plaid", "starnight", "chocodot", "softlav", "lavbubble"] },
];
export const pattern = (id: PatternId): Pattern => PATTERNS[id];

const images = new Map<string, Promise<HTMLImageElement>>();
const imageOf = (src: string) => {
  if (!images.has(src)) {
    const p = loadImage(src);
    images.set(src, p);
    p.catch(() => images.delete(src)); // 실패했으면 다음에 다시
  }
  return images.get(src)!;
};

export async function drawPattern(g: G, id: PatternId, w: number, h: number) {
  const p = pattern(id);
  const img = "src" in p ? await imageOf(p.src) : null;
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  if (img) drawCover(g, img, 0, 0, w, h);
  else if ("draw" in p) p.draw(g, w, h, w / 1000);
  g.restore();
}

const thumbs = new Map<string, string>();
/** 고르기 버튼에 쓰는 작은 그림 */
export function patternThumb(id: PatternId) {
  if (typeof document === "undefined") return "";
  const p = pattern(id);
  if ("src" in p) return p.src;
  if (!thumbs.has(id)) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    if (!g) return "";
    g.scale(0.3, 0.3); // 무늬를 조금 크게 보여 줌
    p.draw(g, 430, 430, 0.43);
    thumbs.set(id, c.toDataURL());
  }
  return thumbs.get(id)!;
}
