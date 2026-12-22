"use client";

import { useEffect, useState } from "react";
import { enablePush, syncPush, type PushState } from "@/lib/push";
import { IconBell } from "@/components/icons";
import { useToast } from "@/components/ui";

const KEY = "pairy-push-nudge-closed";

/** 홈: 알림을 안 켠 기기에 SOS 알림 켜기 안내. 닫으면 이 기기에서는 다시 안 나옴 */
export function PushNudge() {
  const toast = useToast();
  const [state, setState] = useState<PushState | null>(null);

  useEffect(() => {
    syncPush()
      .then((s) => {
        let closed = false;
        try {
          closed = localStorage.getItem(KEY) === "1";
        } catch {
          /* 저장소를 못 쓰면 매번 보여 줌 */
        }
        setState(closed ? null : s);
      })
      .catch(() => {});
  }, []);

  if (state !== "off") return null;
  const turnOn = async () => {
    try {
      const s = await enablePush();
      setState(s);
      toast(s === "on" ? "이제 앱을 닫아 둬도 SOS 알림이 와요" : "알림을 허용하지 않았어요. 마이 › 알림에서 다시 켤 수 있어요");
    } catch {
      toast("알림을 켜지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  };
  const close = () => {
    setState(null);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* 무시 */
    }
  };
  return (
    <section className="glass mt-3 mb-3 rounded-[24px] p-4">
      <div className="flex gap-3">
        <span className="mt-0.5 shrink-0">
          <IconBell size={22} />
        </span>
        <div>
          <p className="text-[16px] font-bold">SOS 알림을 켜 주세요</p>
          <p className="mt-0.5 text-[14px] text-sub">팸이 넘어졌을 때, 앱을 닫아 둬도 바로 알려 드려요</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button onClick={turnOn} className="grad-primary h-11 flex-1 rounded-full text-[15px] font-bold text-white">
          알림 켜기
        </button>
        <button onClick={close} className="h-11 rounded-full px-4 text-[15px] font-bold text-sub">
          나중에
        </button>
      </div>
    </section>
  );
}
