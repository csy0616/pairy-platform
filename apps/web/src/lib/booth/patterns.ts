// 프레임 무늬: canvas 에 직접 그림. 크기가 달라도 무늬 굵기가 같게 폭 1000 을 기준으로 단위(u)를 잡음

type G = CanvasRenderingContext2D;
type Pattern = { label: string; ink: string; draw: (g: G, w: number, h: number, u: number) => void };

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
/** 끝이 뾰족한 물결 줄. 양쪽에서 번갈아 들어와 얼룩말 무늬처럼 맞물림 */
function zebra(g: G, w: number, h: number, u: number, base: string, stripe: string) {
  fill(g, w, h, base);
  g.fillStyle = stripe;
  const r = rng(7);
  for (let y = -60 * u, i = 0; y < h + 120 * u; y += 44 * u, i++) {
    const left = i % 2 === 0;
    const len = w * (0.55 + r() * 0.4);
    const x0 = left ? -20 * u : w + 20 * u;
    const dir = left ? 1 : -1;
    const thick = (16 + r() * 14) * u;
    const bend = (30 + r() * 40) * u;
    const tip = y + (left ? 1 : -1) * 34 * u + (r() - 0.5) * 30 * u;
    g.beginPath();
    g.moveTo(x0, y - thick);
    g.bezierCurveTo(x0 + dir * len * 0.35, y - thick - bend, x0 + dir * len * 0.65, tip + bend * 0.6, x0 + dir * len, tip);
    g.bezierCurveTo(x0 + dir * len * 0.65, tip + bend * 0.6 + thick, x0 + dir * len * 0.35, y + thick - bend * 0.6, x0, y + thick);
    g.closePath();
    g.fill();
  }
}
function heart(g: G, x: number, y: number, s: number) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.3);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  g.fill();
}

export const PATTERNS = {
  white: { label: "화이트", ink: "#1F1A22", draw: (g, w, h) => fill(g, w, h, "#FFFFFF") },
  black: { label: "블랙", ink: "#FFFFFF", draw: (g, w, h) => fill(g, w, h, "#141214") },
  mintdot: {
    label: "민트 도트",
    ink: "#5A3A36",
    draw: (g, w, h, u) => {
      fill(g, w, h, gradient(g, w, h, ["#D3F6F2", "#F3FFFD"]));
      dots(g, w, h, 34 * u, 3.4 * u, "#5A3A36");
    },
  },
  pinkcheck: {
    label: "핑크 체크",
    ink: "#A02860",
    draw: (g, w, h, u) => {
      fill(g, w, h, "#FFFFFF");
      const s = 34 * u;
      g.fillStyle = "rgba(255,160,205,0.42)";
      for (let x = 0; x < w; x += s * 2) g.fillRect(x, 0, s, h);
      for (let y = 0; y < h; y += s * 2) g.fillRect(0, y, w, s);
    },
  },
  pinkzebra: { label: "핑크 지브라", ink: "#8A1550", draw: (g, w, h, u) => zebra(g, w, h, u, "#FFE3F1", "#FF9BCB") },
  zebra: { label: "블랙 지브라", ink: "#141014", draw: (g, w, h, u) => zebra(g, w, h, u, "#FFFFFF", "#1A161A") },
  aurora: {
    label: "오로라",
    ink: "#4A3F78",
    draw: (g, w, h) => {
      fill(g, w, h, gradient(g, w, h, ["#FFD1EA", "#D9CCFF", "#C8F0FF", "#FFF4C9", "#FFD1EA"], true));
    },
  },
  leopard: {
    label: "레오파드",
    ink: "#3A2112",
    draw: (g, w, h, u) => {
      fill(g, w, h, "#F0CDA0");
      const r = rng(11);
      const gap = 62 * u;
      for (let y = 0, row = 0; y < h + gap; y += gap * 0.8, row++)
        for (let x = row % 2 ? gap / 2 : 0; x < w + gap; x += gap) {
          const cx = x + (r() - 0.5) * gap * 0.35;
          const cy = y + (r() - 0.5) * gap * 0.3;
          const s = gap * (0.24 + r() * 0.1);
          g.fillStyle = "#B97A3F";
          g.beginPath();
          g.ellipse(cx, cy, s, s * 0.8, r() * 3, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "#3A2112";
          g.lineWidth = 8 * u;
          g.lineCap = "round";
          let a = r() * 6;
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.ellipse(cx, cy, s * 1.15, s * 0.95, 0, a, a + 0.9 + r() * 0.6);
            g.stroke();
            a += 2.1;
          }
        }
    },
  },
  bubbleheart: {
    label: "버블 하트",
    ink: "#B3135F",
    draw: (g, w, h, u) => {
      fill(g, w, h, gradient(g, w, h, ["#FFE6F3", "#FFC9E3"]));
      const r = rng(5);
      for (let i = 0; i < Math.round((w * h) / (5200 * u * u)); i++) {
        g.fillStyle = `rgba(255,${120 + Math.floor(r() * 90)},${190 + Math.floor(r() * 50)},${0.35 + r() * 0.4})`;
        heart(g, r() * w, r() * h, (10 + r() * 22) * u);
      }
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
} satisfies Record<string, Pattern>;

export type PatternId = keyof typeof PATTERNS;
export const PATTERN_IDS = Object.keys(PATTERNS) as PatternId[];
export const pattern = (id: PatternId): Pattern => PATTERNS[id];

export function drawPattern(g: G, id: PatternId, w: number, h: number) {
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  pattern(id).draw(g, w, h, w / 1000);
  g.restore();
}

const thumbs = new Map<string, string>();
/** 고르기 버튼에 쓰는 작은 그림 */
export function patternThumb(id: PatternId) {
  if (typeof document === "undefined") return "";
  if (!thumbs.has(id)) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    if (!g) return "";
    g.scale(0.3, 0.3); // 무늬를 조금 크게 보여 줌
    drawPattern(g, id, 430, 430);
    thumbs.set(id, c.toDataURL());
  }
  return thumbs.get(id)!;
}
