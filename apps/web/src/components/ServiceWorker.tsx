"use client";

import { useEffect } from "react";

/** 배포된 사이트에서만 등록 (개발 중에는 화면이 안 바뀌어 보이는 혼란을 막으려고 끔) */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
