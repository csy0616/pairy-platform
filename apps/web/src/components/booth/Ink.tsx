import { inkLayers, type InkId } from "@/lib/booth/ink";

/** 잉크로 그은 선 하나 (svg 안에서) */
export function InkPath({ d, width, ink, color }: { d: string; width: number; ink?: InkId; color: string }) {
  return inkLayers(ink, color).map((l, i) => (
    <path
      key={i}
      d={d}
      fill="none"
      stroke={l.color}
      strokeOpacity={l.alpha}
      strokeWidth={l.w * width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={l.dash ? `${Math.max(0.01, l.dash[0] * width)} ${l.dash[1] * width}` : undefined}
      strokeDashoffset={l.shift ? -l.shift * width : undefined}
    />
  ));
}
