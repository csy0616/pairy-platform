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

/** 마스크 p 의 경계를 사진(guide)의 실제 윤곽선에 맞춤 */
export function guidedFilter(guide: Float32Array, p: Float32Array, w: number, h: number, r: number, eps: number) {
  const mul = (a: Float32Array, b: Float32Array) => a.map((v, i) => v * b[i]);
  const mI = boxMean(guide, w, h, r);
  const mP = boxMean(p, w, h, r);
  const cIP = boxMean(mul(guide, p), w, h, r);
  const cII = boxMean(mul(guide, guide), w, h, r);
  const a = new Float32Array(p.length);
  const b = new Float32Array(p.length);
  for (let i = 0; i < p.length; i++) {
    a[i] = (cIP[i] - mI[i] * mP[i]) / (cII[i] - mI[i] * mI[i] + eps);
    b[i] = mP[i] - a[i] * mI[i];
  }
  const mA = boxMean(a, w, h, r);
  const mB = boxMean(b, w, h, r);
  return p.map((_, i) => Math.min(1, Math.max(0, mA[i] * guide[i] + mB[i])));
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
    const v = raw[i] > 0.9 ? Math.max(refined[i], 0.75) : raw[i] < 0.03 ? Math.min(refined[i], 0.15) : refined[i];
    const t = Math.min(1, Math.max(0, (v - 0.2) / 0.5));
    alpha[i] = t * t * (3 - 2 * t);
  }
  const seen = new Uint8Array(alpha.length);
  const stack: number[] = [];
  const region = (start: number, person: boolean) => {
    const list = [start];
    let edge = false;
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i / w) | 0;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if (j >= 0 && !seen[j] && alpha[j] > 0.5 === person) {
          seen[j] = 1;
          stack.push(j);
          list.push(j);
        }
    }
    return { list, edge };
  };
  const total = w * h;
  let area = 0;
  for (let i = 0; i < alpha.length; i++) {
    if (seen[i]) continue;
    const person = alpha[i] > 0.5;
    const { list, edge } = region(i, person);
    if (person && list.length < total * 0.012) for (const j of list) alpha[j] = 0;
    else if (person) area += list.length;
    else if (!edge && list.length < total * 0.006) for (const j of list) alpha[j] = 1; // 팔 사이 같은 큰 틈은 그대로
  }
  return { alpha, area: area / total };
}
