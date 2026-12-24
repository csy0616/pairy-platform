"use client";

import { useEffect } from "react";
import { applyTheme, setFamTheme, useActiveTheme } from "@/lib/theme-store";
import { isNativeApp, native } from "@/lib/native";
import { isThemeId, type ThemeId } from "@/lib/theme";

// 테마 글꼴은 그 테마를 쓸 때만 내려받음 (한글 글꼴 CSS가 커서 처음부터 다 넣지 않음)
const FONTS: Record<ThemeId, () => Promise<unknown>> = {
  clean: () => Promise.all([import("@fontsource/bagel-fat-one/400.css"), import("@fontsource/do-hyeon/400.css")]),
  dream: () => import("@fontsource/quicksand/700.css"),
  fairy: () => Promise.all([import("@fontsource/gowun-batang/700.css"), import("@fontsource/gowun-dodum/400.css")]),
  gyaru: () => Promise.all([import("@fontsource/bagel-fat-one/400.css"), import("@fontsource/gowun-dodum/400.css")]),
  mono: () => import("@fontsource/silkscreen/400.css"),
};

export function ThemeRuntime() {
  const theme = useActiveTheme();
  useEffect(() => {
    FONTS[theme]().catch(() => {}); // 실패하면 기본 글꼴로 보임
  }, [theme]);
  useEffect(() => {
    applyTheme();
    const t = setInterval(applyTheme, 60_000); // 저녁 7시 · 아침 7시에 자동으로 바뀌게
    return () => clearInterval(t);
  }, []);
  // 앱: 폰 상태 표시줄 글자색을 화면 밝기에 맞춤
  useEffect(() => {
    if (!isNativeApp()) return;
    const el = document.documentElement;
    const tell = () => void native("status.dark", { dark: "dark" in el.dataset }).catch(() => {});
    tell();
    const o = new MutationObserver(tell);
    o.observe(el, { attributeFilter: ["data-dark"] });
    return () => o.disconnect();
  }, []);
  return null;
}

/** 이 컴포넌트가 화면에 있는 동안 방장이 고른 그룹 테마로 */
export function FamThemeScope({ theme }: { theme: string | null | undefined }) {
  useEffect(() => {
    setFamTheme(isThemeId(theme) ? theme : null);
    return () => setFamTheme(null);
  }, [theme]);
  return null;
}
