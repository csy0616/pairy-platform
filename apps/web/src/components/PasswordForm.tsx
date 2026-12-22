"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { AuthField, authInput, authMessage } from "./AuthShell";
import { Button, useToast } from "./ui";

const MIN = 6; // Supabase Auth 기본값 · 회원가입 화면과 같음

/** 새 비밀번호 두 번 입력 (계정 화면 · 비밀번호 재설정 메일 링크에서 같이 씀) */
export function PasswordForm({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [saving, setSaving] = useState(false);
  const short = pw.length > 0 && pw.length < MIN;
  const differ = again.length > 0 && again !== pw;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await getSupabase().auth.updateUser({ password: pw });
    setSaving(false);
    if (error) return toast(authMessage(error.message));
    toast("비밀번호를 바꿨어요");
    onDone();
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <AuthField label="새 비밀번호" hint={short ? `${MIN}자 이상으로 정해 주세요` : undefined} bad={short}>
        <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={`${authInput} glass`} />
      </AuthField>
      <AuthField label="한 번 더" hint={differ ? "두 비밀번호가 달라요" : undefined} bad={differ}>
        <input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className={`${authInput} glass`} />
      </AuthField>
      <Button type="submit" loading={saving} disabled={pw.length < MIN || pw !== again}>
        비밀번호 바꾸기
      </Button>
    </form>
  );
}
