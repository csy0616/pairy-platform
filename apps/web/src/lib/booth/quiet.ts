// MediaPipe 는 "준비됐어요" 같은 안내도 console.error 로 찍어서 개발 화면에 빨간 오류처럼 보임. 안내만 숨기고 진짜 오류는 그대로 둠
let on = false;
export function hideMediaPipeInfo() {
  if (on || process.env.NODE_ENV === "production") return;
  on = true;
  const real = console.error;
  console.error = (...a: unknown[]) => {
    if (typeof a[0] === "string" && /^INFO: Created TensorFlow Lite/.test(a[0])) return;
    real(...a);
  };
}
