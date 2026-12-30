"use client";

import { api } from "@/lib/api";
import { downloadBlob } from "@/lib/share";
import { kstDate } from "@/lib/date";

/** 내 데이터 받기: 내가 볼 수 있는 내 정보를 JSON 파일 하나로 */
export async function downloadMyData() {
  const [profile, steps, friends, fams, safety, alerts, devices] = await Promise.all([
    api.getMyCard(),
    api.getSteps(),
    api.listFriends(),
    api.listMyFams(),
    api.getSafety(),
    api.listAlertHistory(100),
    api.listDevices(),
  ]);
  const data = {
    만든_시각: new Date().toISOString(),
    profile,
    steps,
    // 다른 사람 정보는 화면에 보이는 이름까지만
    friends: friends.map((f) => ({ nickname: f.nickname, status: f.status, meet_count: f.meet_count, since: f.accepted_at })),
    fams: fams.map((f) => ({ name: f.name, member_count: f.member_count, created_at: f.created_at })),
    safety,
    alerts: alerts.filter((a) => a.is_mine),
    devices: devices.map((d) => ({ name: d.name, meet_count: d.meet_count, created_at: d.created_at })),
  };
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `pairy-my-data-${kstDate()}.json`);
}
