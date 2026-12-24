// 기념일 도트 그림: 페어리 모자와 방에 놓이는 것

import type { Decor, Hat } from "@/lib/occasions";

type G = CanvasRenderingContext2D;
const INK = "#5a1f4a";
export const dot = (g: G, c: string, x: number, y: number, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};
const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
/** 테두리 있는 하트. k = 확대 */
function heart(g: G, x: number, y: number, c: string, k = 1) {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) HEART.forEach((r, j) => [...r].forEach((q, i) => q === "1" && dot(g, INK, x + (i - 3) * k + dx, y + j * k + dy, k, k)));
  HEART.forEach((r, j) => [...r].forEach((q, i) => q === "1" && dot(g, c, x + (i - 3) * k, y + j * k, k, k)));
  dot(g, "#ffffff", x - 2 * k, y + k, k, k);
}
/** 줄마다 [왼쪽, 오른쪽] 을 채우고 테두리를 두름 */
export function rows(g: G, x: number, y: number, list: [number, number][], fill: (i: number, j: number) => string) {
  list.forEach(([a, b], j) => dot(g, INK, x + a - 1, y + j, b - a + 3, 1));
  dot(g, INK, x + list[0][0], y - 1, list[0][1] - list[0][0] + 1, 1);
  const z = list[list.length - 1];
  dot(g, INK, x + z[0], y + list.length, z[1] - z[0] + 1, 1);
  list.forEach(([a, b], j) => {
    for (let i = a; i <= b; i++) dot(g, fill(i, j), x + i, y + j);
  });
}

/** x = 머리 가운데, y = 머리 꼭대기 */
export function hat(g: G, kind: Hat, x: number, y: number) {
  if (kind === "santa") {
    rows(g, x, y - 10, [[1, 5], [-1, 8], [-3, 10], [-5, 11], [-6, 11], [-7, 10], [-8, 9], [-9, 9], [-9, 9]], (i, j) => (i < -3 + j * -0.4 ? "#ff6b7d" : i > 6 ? "#c41f3c" : "#ea3350"));
    rows(g, x, y - 1, [[-10, 10], [-11, 11], [-11, 11], [-10, 10]], (i, j) => (j === 3 ? "#e3dce8" : "#ffffff"));
    rows(g, x + 12, y - 8, [[-1, 1], [-2, 2], [-2, 2], [-2, 2], [-1, 1]], (i, j) => (j > 3 ? "#e3dce8" : "#ffffff"));
  } else if (kind === "cone") {
    rows(g, x, y - 13, Array.from({ length: 16 }, (_, j) => [-Math.floor(j / 2), Math.floor(j / 2)] as [number, number]), (i, j) => ["#ff8fc0", "#fff3f8", "#a98bff"][Math.floor((j + i + 40) / 4) % 3]);
    rows(g, x, y - 17, [[-1, 1], [-2, 2], [-2, 2], [-1, 1]], () => "#ffd84a");
  } else if (kind === "witch") {
    rows(g, x, y - 12, [[3, 5], [2, 5], [1, 4], [0, 4], [-1, 4], [-2, 4], [-3, 5], [-4, 5], [-5, 6]], (i) => (i < -1 ? "#6f52a8" : "#4a3180"));
    rows(g, x, y - 3, [[-6, 6], [-6, 6]], () => "#ff9a3d");
    rows(g, x, y - 1, [[-12, 12], [-14, 14]], () => "#4a3180");
  } else if (kind === "heart" || kind === "candy") {
    for (let i = -10; i <= 10; i++) dot(g, INK, x + i, y + 1 + Math.round((i * i) / 34), 1, 2);
    for (const s of [-1, 1]) {
      dot(g, INK, x + s * 7, y - 4, 1, 6);
      if (kind === "heart") heart(g, x + s * 8, y - 10, s < 0 ? "#ff4f92" : "#ff7eb0");
      else {
        rows(g, x + s * 8, y - 9, [[-1, 1], [-2, 2], [-2, 2], [-2, 2], [-1, 1]], (i, j) => ((i + j + 8) % 3 ? "#ffffff" : "#7fd9cb"));
        for (const e of [-1, 1]) rows(g, x + s * 8 + e * 4, y - 8, [[0, 0], [0, 0], [0, 0]], () => "#7fd9cb");
      }
    }
  } else {
    // 배씨댕기: 가르마에 얹는 작은 꽃 장식
    for (let i = -10; i <= 10; i++) dot(g, "#c4304c", x + i, y + 1 + Math.round((i * i) / 34), 1, 2);
    rows(g, x, y - 5, [[-2, 2], [-3, 3], [-4, 4], [-4, 4], [-4, 4], [-3, 3], [-2, 2]], (i, j) => (Math.abs(i) + Math.abs(j - 3) < 2 ? "#fff3c4" : (i + j + 8) % 2 ? "#ffd35c" : "#f25f7a"));
  }
}

/** x = 가운데, y = 바닥. t = 초 */
export function decor(g: G, kind: Decor, x: number, y: number, t: number) {
  if (kind === "tree") {
    dot(g, INK, x - 4, y - 7, 9, 7);
    dot(g, "#a8683c", x - 3, y - 7, 7, 6);
    for (const [top, n, w] of [[-26, 19, 17], [-37, 16, 13], [-47, 14, 9]] as const)
      rows(g, x, y + top, Array.from({ length: n }, (_, j) => [-Math.round(((j + 1) / n) * w), Math.round(((j + 1) / n) * w)] as [number, number]), (i, j) => (j === n - 1 || (j === n - 2 && i % 3) ? "#ffffff" : i < -j * 0.35 ? "#6fcb95" : i > j * 0.4 ? "#2f8a63" : "#48ac79"));
    [[-3, -35], [5, -29], [-9, -14], [2, -18], [10, -13], [-4, -23], [3, -42]].forEach(([a, b], i) => {
      const lit = Math.floor(t * 2 + i * 0.7) % 3 > 0;
      dot(g, INK, x + a - 1, y + b - 1, 4, 4);
      dot(g, lit ? ["#ffd84a", "#ff5f86", "#8fd8ff"][i % 3] : ["#c79a2a", "#b8355a", "#4f93bf"][i % 3], x + a, y + b, 2, 2);
    });
    const s = y - 52;
    for (const [a, b, w, h] of [[-1, -4, 3, 9], [-4, -1, 9, 3], [-2, -2, 5, 5]]) dot(g, INK, x + a - 1, s + b - 1, w + 2, h + 2);
    for (const [a, b, w, h] of [[-1, -4, 3, 9], [-4, -1, 9, 3], [-2, -2, 5, 5]]) dot(g, "#ffd84a", x + a, s + b, w, h);
    dot(g, "#fff8d0", x - 1, s - 1, 2, 2);
  } else if (kind === "cake") {
    rows(g, x, y - 2, [[-17, 17], [-15, 15]], () => "#ffffff");
    rows(g, x, y - 14, Array.from({ length: 11 }, () => [-14, 14] as [number, number]), (i, j) => (j < 3 || (j < 5 && (i + 20) % 6 < 3) ? "#ffffff" : j === 7 ? "#ff8fc0" : "#ffc4dc"));
    rows(g, x, y - 24, Array.from({ length: 9 }, () => [-9, 9] as [number, number]), (i, j) => (j < 2 || (j < 4 && (i + 20) % 5 < 2) ? "#ffffff" : "#d9c4ff"));
    [-6, 0, 6].forEach((a, i) => {
      rows(g, x + a, y - 32, Array.from({ length: 6 }, () => [0, 1] as [number, number]), (_, j) => (j % 2 ? "#ffffff" : ["#ff7eb0", "#8f7bff", "#5fcfc0"][i]));
      const f = Math.floor(t * 7 + i) % 2;
      dot(g, "#ff9a3d", x + a, y - 36 - f, 2, 3 + f);
      dot(g, "#fff3a8", x + a, y - 35, 1, 2);
    });
  } else if (kind === "balloon") {
    [[-7, -48, "#ff7eb0"], [7, -56, "#ff4f92"], [0, -36, "#ffb3d0"]].forEach(([a, b, c], i) => {
      const s = Math.round(Math.sin(t * 1.1 + i * 2) * 1.6);
      for (let k = 0; k < -(b as number) - 12; k++) dot(g, "#8a6a86", x + (a as number) * (1 - k / (-(b as number) - 12)) + (k < 8 ? s : 0), y + (b as number) + 12 + k + 0);
      heart(g, x + (a as number) + s, y + (b as number), c as string, 2);
    });
  } else if (kind === "lolly") {
    [[-7, 0, "#ff9cc4"], [8, 9, "#7fd9cb"]].forEach(([a, d, c]) => {
      const [cx, cy] = [x + (a as number), y - 36 + (d as number)];
      rows(g, cx, cy, Array.from({ length: 36 - (d as number) }, () => [0, 1] as [number, number]), () => "#ffffff");
      const R = 9;
      for (let j = -R - 1; j <= R + 1; j++)
        for (let i = -R - 1; i <= R + 1; i++) {
          const r = Math.hypot(i, j);
          if (r > R + 1.2) continue;
          dot(g, r > R + 0.2 ? INK : Math.sin(Math.atan2(j, i) * 2 + r * 0.75) > 0 ? (c as string) : "#ffffff", cx + i, cy + j);
        }
    });
  } else if (kind === "pumpkin") {
    rows(g, x, y - 23, [[-1, 1], [-1, 1], [-1, 2]], () => "#5f9a4a");
    rows(g, x, y - 19, [6, 10, 13, 15, 16, 17, 17, 17, 17, 17, 16, 16, 15, 14, 12, 9, 5].map((w) => [-w, w] as [number, number]), (i) => (Math.abs(i) % 7 === 5 ? "#e0701f" : i < -8 ? "#ffb45c" : "#ff9234"));
    const lit = Math.floor(t * 5) % 7 ? "#fff0a0" : "#ffd45c";
    for (const s of [-1, 1]) [0, 1, 2, 3].forEach((k) => dot(g, lit, x + s * 7 - k, y - 14 + k, k * 2 + 1));
    dot(g, lit, x - 8, y - 8, 17, 2);
    dot(g, lit, x - 6, y - 6, 13, 2);
    dot(g, "#ff9234", x - 3, y - 8, 3);
    dot(g, "#ff9234", x + 2, y - 6, 3);
  } else {
    // 청사초롱
    const s = Math.round(Math.sin(t * 1.3) * 1.4);
    dot(g, INK, x - 14, y - 58, 2, 58);
    dot(g, INK, x - 14, y - 58, 16, 2);
    dot(g, INK, x, y - 56, 1, 6);
    rows(g, x + s, y - 48, [[-5, 5], [-7, 7]], () => "#ffd35c");
    rows(g, x + s, y - 45, Array.from({ length: 22 }, () => [-9, 9] as [number, number]), (i, j) => (j < 11 ? (i < -4 ? "#ff7a86" : "#e8455c") : i < -4 ? "#6f9cf0" : "#3f6fd0"));
    rows(g, x + s, y - 22, [[-7, 7], [-5, 5]], () => "#ffd35c");
    for (const a of [-3, 0, 3]) dot(g, "#e8455c", x + s + a, y - 19, 1, 9 - Math.abs(a));
    g.globalAlpha = 0.22 + Math.sin(t * 3) * 0.05;
    dot(g, "#fff3b0", x + s - 5, y - 41, 11, 14);
    g.globalAlpha = 1;
  }
}
