import { useId } from "react";
import { MIX_DIR, mixLayers, type InkId } from "@/lib/booth/ink";

/** 잉크로 그은 선 하나 (svg 안에서) */
export function InkPath({ d, width, ink, color, span = 100 }: { d: string; width: number; ink?: InkId; color: string; /** 여러 색이 한 바퀴 도는 길이 */ span?: number }) {
  const id = useId();
  const layers = mixLayers(ink, color);
  const many = (colors: string[]) => colors.some((c) => c !== colors[0]);
  const paths = layers.map((l, i) => (
    <path
      key={i}
      d={d}
      fill="none"
      stroke={many(l.colors) ? `url(#${id}${i})` : l.color}
      strokeOpacity={l.alpha}
      strokeWidth={l.w * width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={l.dash ? `${Math.max(0.01, l.dash[0] * width)} ${l.dash[1] * width}` : undefined}
      strokeDashoffset={l.shift ? -l.shift * width : undefined}
    />
  ));
  if (!layers.some((l) => many(l.colors))) return paths;
  return (
    <>
      <defs>
        {layers.map(
          (l, i) =>
            many(l.colors) && (
              <linearGradient key={i} id={`${id}${i}`} gradientUnits="userSpaceOnUse" spreadMethod="repeat" x1={0} y1={0} x2={MIX_DIR[0] * span} y2={MIX_DIR[1] * span}>
                {[...l.colors, l.colors[0]].map((c, k) => (
                  <stop key={k} offset={k / l.colors.length} stopColor={c} />
                ))}
              </linearGradient>
            ),
        )}
      </defs>
      {paths}
    </>
  );
}
