import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/gowun-batang/400.css";
import "@fontsource/gowun-batang/700.css";
import "./globals.css";
import "./fx.css";
import "./themes.css"; // globals 다음에: 같은 클래스를 테마 값으로 덮어씀
import { BottomNav } from "@/components/BottomNav";
import { FairyVisit } from "@/components/fairy/FairyVisit";
import { SkyFx } from "@/components/fx/SkyFx";
import { BgmDock } from "@/components/BgmDock";
import { AlertListener } from "@/components/AlertListener";
import { DemoBadge } from "@/components/DemoBadge";
import { ServiceWorker } from "@/components/ServiceWorker";
import { Trail } from "@/lib/trail";
import { ThemeRuntime } from "@/components/ThemeRuntime";
import { THEME_BOOT } from "@/lib/theme";
import { ToastProvider } from "@/components/ui";

export const metadata: Metadata = {
  title: "Pairy 페어리",
  description: "친구와 맞대는 안전 키링, 페어리",
  icons: { apple: "/icons/apple-180.png" },
  appleWebApp: { capable: true, title: "Pairy", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme 는 THEME_BOOT 가 React 보다 먼저 붙임 -> 서버 HTML과 달라도 경고하지 않게
    <html lang="ko" data-theme="clean" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <ThemeRuntime />
        <ServiceWorker />
        <div className="pairy-bg" />
        <ToastProvider>
          <div className="relative mx-auto min-h-dvh max-w-[430px]">
            {children}
            <Suspense>
              <Trail />
              <BottomNav />
              <SkyFx />
              <BgmDock />
              <FairyVisit />
              <AlertListener />
            </Suspense>
            <DemoBadge />
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
