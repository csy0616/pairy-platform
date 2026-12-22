"use client";

// 비밀번호 재설정: 메일의 링크로 열림
//   링크를 열면 Supabase 클라이언트가 주소의 코드를 로그인 세션으로 바꿈 -> 새 비밀번호 입력
//   Supabase 대시보드 > Authentication > URL Configuration 의 Redirect URLs 에 /auth/reset 주소를 넣어야 함

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase, IS_DEMO } from "@/lib/supabase/client";
import { AuthShell } from "@/components/AuthShell";
import { PasswordForm } from "@/components/PasswordForm";
import { Button, Loading } from "@/components/ui";

export default function ResetPage() {
  const router = useRouter();
  const [state, setState] = useState<"checking" | "ready" | "expired">("checking");

  useEffect(() => {
    let alive = true;
    const check = IS_DEMO ? Promise.resolve(false) : getSupabase().auth.getSession().then(({ data }) => !!data.session); // 주소의 코드 교환이 끝난 뒤에 답이 옴
    check.catch(() => false).then((ok) => alive && setState(ok ? "ready" : "expired"));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <AuthShell title="비밀번호 재설정" back="/login">
      <div className="pt-8">
        {state === "checking" && <Loading />}
        {state === "ready" && <PasswordForm onDone={() => router.replace("/home")} />}
        {state === "expired" && (
          <div className="text-center">
            <p className="text-[17px] font-bold">링크가 만료됐어요</p>
            <p className="mt-2 mb-6 text-[14px] text-sub">로그인 화면에서 재설정 메일을 다시 받아 주세요. 메일을 받은 기기의 같은 브라우저에서 열어야 해요.</p>
            <Button href="/login">로그인 화면으로</Button>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
