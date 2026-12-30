"use client";

import { api } from "@/lib/api";
import { downloadBlob } from "@/lib/share";
import { kstDate } from "@/lib/date";

/** 내 데이터 받기: 내가 볼 수 있는 내 정보를 JSON 파일 하나로 */
export async function downloadMyData() {
  const [diary, social, people, profile, steps, friends, fams, safety, alerts, devices] = await Promise.all([
    api
      .listDiary()
      .then((list) => Promise.all(list.map((p) => api.getDiaryPage(p.month, p.page))))
      .catch(() => []),
    api.getProfile((await api.getMe()).friend_code).catch(() => null),
    api.listPeople().catch(() => []),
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
    posts: social?.posts.map((p) => ({ kind: p.kind, title: p.title, caption: p.caption, link: p.link, audience: p.audience, created_at: p.created_at })) ?? [],
    diary: diary.map((d) => d && { month: d.month, page: d.page, paper: d.paper, texts: (d.items as { text?: string; caption?: string }[]).flatMap((i) => i.text || i.caption || []) }),
    friend_notes: people.filter((p) => p.alias || p.memo).map((p) => ({ alias: p.alias, memo: p.memo })),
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
