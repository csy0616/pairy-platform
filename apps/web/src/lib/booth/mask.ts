// 사람 마스크 다듬기 (화면과 상관없는 계산만 -> 테스트하기 쉽게). 값은 0(배경) ~ 1(사람)

/** (2r+1)² 상자 평균 */
function boxMean(src: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const pass = (from: Float32Array, to: Float32Array, n: number, lines: number, step: number, line: number) => {
    for (let j = 0; j < lines; j++) {
      const o = j * line;
      let sum = 0;
      let cnt = 0;
      for (let i = 0; i < Math.min(r, n); i++, cnt++) sum += from[o + i * step];
      for (let i = 0; i < n; i++) {
        if (i + r < n) {
          sum += from[o + (i + r) * step];
          cnt++;
        }
        if (i - r - 1 >= 0) {
          sum -= from[o + (i - r - 1) * step];
          cnt--;
        }
        to[o + i * step] = sum / cnt;
      }
    }
  };
  pass(src, tmp, w, h, 1, w);
  pass(tmp, out, h, w, w, 1);
  return out;
}

/** 마스크 p 의 경계를 사진의 실제 윤곽선에 맞춤. 밝기가 같아도 색이 다르면 선으로 보게 세 색을 다 씀 (rgb 는 0~1, 점마다 셋) */
export function guidedFilter(rgb: Float32Array, p: Float32Array, w: number, h: number, r: number, eps: number) {
  const n = w * h;
  const ch = [0, 1, 2].map((c) => Float32Array.from({ length: n }, (_, i) => rgb[i * 3 + c]));
  const mean = (f: (i: number) => number) => boxMean(Float32Array.from({ length: n }, (_, i) => f(i)), w, h, r);
  const m = ch.map((c) => boxMean(c, w, h, r));
  const mp = boxMean(p, w, h, r);
  const cp = ch.map((c) => mean((i) => c[i] * p[i]));
  const pair = [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2]].map(([a, b]) => mean((i) => ch[a][i] * ch[b][i]));
  const A = [0, 1, 2].map(() => new Float32Array(n));
  const B = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [m[0][i], m[1][i], m[2][i]];
    const rr = pair[0][i] - x * x + eps;
    const rg = pair[1][i] - x * y;
    const rb = pair[2][i] - x * z;
    const gg = pair[3][i] - y * y + eps;
    const gb = pair[4][i] - y * z;
    const bb = pair[5][i] - z * z + eps;
    const [c0, c1, c2] = [cp[0][i] - x * mp[i], cp[1][i] - y * mp[i], cp[2][i] - z * mp[i]];
    const [i0, i1, i2, i3, i4, i5] = [gg * bb - gb * gb, rb * gb - rg * bb, rg * gb - rb * gg, rr * bb - rb * rb, rb * rg - rr * gb, rr * gg - rg * rg];
    const det = rr * i0 + rg * i1 + rb * i2 || 1e-9;
    const [a0, a1, a2] = [(i0 * c0 + i1 * c1 + i2 * c2) / det, (i1 * c0 + i3 * c1 + i4 * c2) / det, (i2 * c0 + i4 * c1 + i5 * c2) / det];
    A[0][i] = a0;
    A[1][i] = a1;
    A[2][i] = a2;
    B[i] = mp[i] - a0 * x - a1 * y - a2 * z;
  }
  const a = A.map((v) => boxMean(v, w, h, r));
  const b0 = boxMean(B, w, h, r);
  return p.map((_, i) => Math.min(1, Math.max(0, a[0][i] * ch[0][i] + a[1][i] * ch[1][i] + a[2][i] * ch[2][i] + b0[i])));
}

export type Box = { x: number; y: number; w: number; h: number };
/** 사람이 있는 자리. 없으면 null */
export function personBox(p: Float32Array, w: number, h: number, line = 0.4): Box | null {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (p[y * w + x] > line) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/**
 * 가까이서 다시 볼 자리들: 사람 둘레 전체 한 칸 + 겹치는 정사각 칸들
 * 모델은 256칸으로만 봐서, 전체를 한 번에 보면 뻗은 팔 · 손가락이 몇 칸밖에 안 됨
 */
export function lookBoxes(b: Box, w: number, h: number): Box[] {
  const pad = Math.max(b.w, b.h) * 0.14; // 처음에 놓친 손끝까지 들어오게
  const x0 = Math.max(0, b.x - pad);
  const y0 = Math.max(0, b.y - pad);
  const x1 = Math.min(w, b.x + b.w + pad);
  const y1 = Math.min(h, b.y + b.h + pad);
  const [bw, bh] = [x1 - x0, y1 - y0];
  const s = Math.min(bw, bh, Math.max(bw, bh) * 0.62);
  const side = Math.max(s, Math.max(bw, bh) * 0.5);
  const cut = (from: number, len: number, max: number) => {
    const n = Math.max(1, Math.ceil((len - side * 0.4) / (side * 0.6)));
    return Array.from({ length: n }, (_, i) => Math.max(0, Math.min(max - Math.min(side, max), from + (n === 1 ? (len - side) / 2 : ((len - side) * i) / (n - 1)))));
  };
  const xs = cut(x0, bw, w);
  const ys = cut(y0, bh, h);
  return [{ x: x0, y: y0, w: bw, h: bh }, ...ys.flatMap((y) => xs.map((x) => ({ x, y, w: Math.min(side, w), h: Math.min(side, h) })))];
}

/**
 * 증명사진: 어깨 아래에서 옷이 배경으로 잘못 보인 곳을 채움 (p 를 바로 고침)
 * 몸은 위에서 아래로 넓어지기만 하므로, 위 줄에 몸이 있던 자리는 아래로도 몸이라고 봄
 */
export function fillBody(p: Float32Array, w: number, h: number) {
  const widths = Array.from({ length: h }, (_, y) => {
    let n = 0;
    for (let x = 0; x < w; x++) if (p[y * w + x] > 0.5) n++;
    return n;
  });
  // 목 = 얼굴 아래(35~80%)에서 가장 좁은 줄
  let neck = Math.round(h * 0.5);
  for (let y = Math.round(h * 0.35); y < h * 0.8; y++) if (widths[y] > w * 0.05 && widths[y] < widths[neck]) neck = y;
  // 목 옆 빈 곳까지 채우지 않게, 어깨가 거의 다 벌어진 줄부터
  const full = Math.max(...widths.slice(neck));
  let start = neck;
  while (start < h - 1 && widths[start] < full * 0.8) start++;
  let left = w;
  let right = -1;
  for (let y = start; y < h; y++) {
    let l = -1;
    let r = -1;
    for (let x = 0; x < w; x++)
      if (p[y * w + x] > 0.5) {
        if (l < 0) l = x;
        r = x;
      }
    if (l >= 0) {
      left = Math.min(left, l);
      right = Math.max(right, r);
    }
    for (let x = left; x <= right; x++) p[y * w + x] = Math.max(p[y * w + x], 0.97);
  }
}

/** 가장자리를 부드럽게 정리하고, 떨어진 잡티는 지우고, 몸 안의 작은 구멍은 메움 */
export function cleanMask(refined: Float32Array, raw: Float32Array, w: number, h: number) {
  const alpha = new Float32Array(refined.length);
  for (let i = 0; i < alpha.length; i++) {
    // 모델이 확실하다고 한 안쪽은 사진 무늬 때문에 흐려지지 않게
    const v = raw[i] > 0.9 ? Math.max(refined[i], 0.8) : raw[i] < 0.03 ? Math.min(refined[i], 0.12) : refined[i];
    const t = Math.min(1, Math.max(0, (v - 0.22) / 0.52));
    alpha[i] = t * t * (3 - 2 * t);
  }
  const mark = new Int32Array(alpha.length); // 덩어리 번호
  const stack: number[] = [];
  const blobs: { person: boolean; edge: boolean; list: number[]; sure: number }[] = [];
  for (let s = 0; s < alpha.length; s++) {
    if (mark[s]) continue;
    const person = alpha[s] > 0.5;
    const list = [s];
    let edge = false;
    let sure = 0;
    mark[s] = blobs.length + 1;
    stack.push(s);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i / w) | 0;
      sure += raw[i];
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if (j >= 0 && !mark[j] && alpha[j] > 0.5 === person) {
          mark[j] = mark[s];
          stack.push(j);
          list.push(j);
        }
    }
    blobs.push({ person, edge, list, sure: sure / list.length });
  }
  const total = w * h;
  const big = blobs.map((b) => b.person && b.list.length > total * 0.012);
  /** 몸에서 살짝 떨어진 손 · 소매인지 */
  const beside = (list: number[]) => {
    const r = Math.round(w * 0.05);
    for (let k = 0; k < list.length; k += 1 + (list.length >> 7)) {
      const x = list[k] % w;
      const y = (list[k] / w) | 0;
      for (let q = 0; q < 16; q++) {
        const a = (q / 16) * Math.PI * 2;
        for (const d of [r * 0.4, r]) {
          const [u, v] = [Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d)];
          if (u >= 0 && v >= 0 && u < w && v < h && big[mark[v * w + u] - 1]) return true;
        }
      }
    }
    return false;
  };
  let area = 0;
  blobs.forEach(({ person, edge, list, sure }, k) => {
    if (person) {
      const keep = big[k] || (list.length > total * 0.0012 && sure > 0.6 && beside(list));
      if (keep) area += list.length;
      else for (const j of list) alpha[j] = 0;
    } else if (!edge && (list.length < total * 0.0015 || (sure > 0.3 && list.length < total * 0.012))) for (const j of list) alpha[j] = 1; // 팔 사이 같은 진짜 틈은 그대로
  });
  return { alpha, area: area / total };
}

/** 반쯤 비치는 가장자리(머리카락 · 움직여서 번진 손)에 섞인 원래 배경색을, 안쪽 사람 색으로 바꿈. rgb 를 바로 고침 */
export function cleanEdge(rgb: Float32Array, alpha: Float32Array, w: number, h: number, r: number) {
  const n = w * h;
  const solid = alpha.map((a) => (a > 0.94 ? 1 : 0));
  let near = boxMean(solid, w, h, r);
  let col = [0, 1, 2].map((c) => boxMean(Float32Array.from({ length: n }, (_, i) => rgb[i * 3 + c] * solid[i]), w, h, r));
  near = boxMean(near, w, h, r >> 1);
  col = col.map((v) => boxMean(v, w, h, r >> 1));
  for (let i = 0; i < n; i++) {
    const a = alpha[i];
    if (a <= 0 || a > 0.94 || near[i] < 0.02) continue;
    const k = 1 - a;
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] += (col[c][i] / near[i] - rgb[i * 3 + c]) * Math.min(1, k * 1.15);
  }
}
