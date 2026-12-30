"use client";

// 글씨체 관리. 이 기기에만 저장

import { FontManager } from "@/components/FontManager";
import { TopBar } from "@/components/ui";

export default function FontsPage() {
  return (
    <main className="px-5 pb-6">
      <TopBar back={true} title="글씨체" className="-mx-5 mb-2" />
      <FontManager />
    </main>
  );
}
