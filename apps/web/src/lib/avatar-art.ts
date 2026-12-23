// 사진이 없는 사람의 기본 프로필: 우리 스티커 + 단색 바탕. 같은 사람은 늘 같은 그림

export const AVATAR_STICKERS = ["angelbunny", "ginghamheart", "satinbow", "hibiscus", "jellycherry", "jellybutterfly", "quiltheart", "pixelheart", "chromeflower", "waxseal", "jellycrown", "pinkdigicam", "dialphone", "chromecherry", "pearlbunny", "jellyflower", "pinkheadphones", "chromestar", "glossheart", "berrypin", "jellyribbon"] as const;
export const AVATAR_TINTS = ["#F6DCE4", "#E3DDF0", "#DCE7F2", "#DDEBE2", "#F3E8D3", "#E9E6E8"] as const;
/** 사진 없는 명함의 바탕 (public/backgrounds) */
const CARD_BACKS = ["aurora", "crystal", "lavbubble", "pearl", "plaid", "pinkbubble", "leopard"] as const;

export function avatarArt(key: string) {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  // 앞쪽 비트까지 섞어서 비슷한 id 끼리 같은 그림이 덜 나오게
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return {
    sticker: AVATAR_STICKERS[h % AVATAR_STICKERS.length],
    tint: AVATAR_TINTS[Math.floor(h / 21) % AVATAR_TINTS.length],
    back: CARD_BACKS[Math.floor(h / 126) % CARD_BACKS.length],
  };
}
