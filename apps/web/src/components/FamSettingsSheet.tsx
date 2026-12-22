"use client";

// 팸 설정 (방장만): 이름 · 색 · 최대 인원

import { useState } from "react";
import { FAM_SIZE, minFamSize } from "@pairy/shared";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { FAM_GRADIENTS } from "@/lib/format";
import { THEMES, THEME_IDS, type ThemeId } from "@/lib/theme";
import type { Fam, FamColor } from "@/lib/types";
import { IconCheck, IconMinus, IconPlus } from "./icons";
import { Button, Sheet, cx, useToast } from "./ui";

const COLORS = Object.keys(FAM_GRADIENTS) as FamColor[];
const COLOR_LABEL: Record<FamColor, string> = { purple: "보라", teal: "청록", coral: "산호", periwinkle: "연보라" };

type Props = { fam: Fam; memberCount: number; onClose: () => void; onSaved: (fam: Fam) => void };

export function FamSettingsSheet({ open, ...props }: Props & { open: boolean }) {
  // 열 때마다 새로 만들어서 항상 저장된 값에서 시작
  return (
    <Sheet open={open} onClose={props.onClose}>
      <Form {...props} />
    </Sheet>
  );
}

function Form({ fam, memberCount, onClose, onSaved }: Props) {
  const toast = useToast();
  const [name, setName] = useState(fam.name);
  const [color, setColor] = useState(fam.color);
  const [size, setSize] = useState(fam.max_members);
  const [theme, setTheme] = useState<ThemeId | null>(fam.theme ?? null);
  const [saving, setSaving] = useState(false);
  const min = minFamSize(memberCount);
  const trimmed = name.trim();
  const changed = trimmed !== fam.name || color !== fam.color || size !== fam.max_members || theme !== (fam.theme ?? null);

  const save = async () => {
    setSaving(true);
    try {
      let saved = await api.updateFam(fam.id, { name: trimmed, color, max_members: size });
      if (theme !== (fam.theme ?? null)) saved = await api.setFamTheme(fam.id, theme);
      onSaved(saved);
      toast("팸 설정을 저장했어요");
      onClose();
    } catch (e) {
      toast(errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <div className="pb-2">
      <h3 className="text-[20px] font-bold">팸 설정</h3>

      <label className="mt-5 block text-[14px] font-bold" htmlFor="fam-name">
        팸 이름
      </label>
      <input
        id="fam-name"
        value={name}
        maxLength={20}
        onChange={(e) => setName(e.target.value)}
        className="glass mt-2 h-13 w-full rounded-2xl px-4 text-[16px] outline-none focus:border-violet"
      />

      <p className="mt-5 text-[14px] font-bold">색</p>
      <div className="mt-2 flex gap-3">
        {COLORS.map((c) => (
          <button
            key={c}
            aria-label={COLOR_LABEL[c]}
            aria-pressed={color === c}
            onClick={() => setColor(c)}
            className={cx("flex size-11 items-center justify-center rounded-full text-[#fff]", color === c && "ring-[3px] ring-violet ring-offset-2")}
            style={{ background: FAM_GRADIENTS[c] }}
          >
            {color === c && <IconCheck size={20} />}
          </button>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <div>
          <p className="text-[14px] font-bold">최대 인원</p>
          <p className="text-[13px] text-sub">
            지금 {memberCount}명 · {min}~{FAM_SIZE.max}명
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            aria-label="인원 줄이기"
            disabled={size <= min}
            onClick={() => setSize((v) => v - 1)}
            className="glass flex size-11 items-center justify-center rounded-full text-violet disabled:opacity-40"
          >
            <IconMinus size={20} />
          </button>
          <span className="w-12 text-center text-[20px] font-bold tabular-nums">{size}명</span>
          <button
            aria-label="인원 늘리기"
            disabled={size >= FAM_SIZE.max}
            onClick={() => setSize((v) => v + 1)}
            className="glass flex size-11 items-center justify-center rounded-full text-violet disabled:opacity-40"
          >
            <IconPlus size={20} />
          </button>
        </div>
      </div>

      <p className="mt-5 text-[14px] font-bold">팸 화면 테마</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {[null, ...THEME_IDS].map((t) => (
          <button
            key={t ?? "own"}
            aria-pressed={theme === t}
            onClick={() => setTheme(t)}
            className={cx("h-9 rounded-full px-3.5 text-[13px] font-bold", theme === t ? "grad-primary" : "glass")}
          >
            {t ? THEMES[t].label : "각자 테마"}
          </button>
        ))}
      </div>

      <Button className="mt-7" onClick={save} loading={saving} disabled={!changed || !trimmed}>
        저장하기
      </Button>
    </div>
  );
}
