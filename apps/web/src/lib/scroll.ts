/** 고른 것이 넘기는 줄의 가운데 오게 (ref 로 씀) */
export const toMiddle = (el: HTMLElement | null) => {
  const row = el?.parentElement;
  if (!el || !row) return;
  const [a, b] = [el.getBoundingClientRect(), row.getBoundingClientRect()];
  row.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, top: a.top + a.height / 2 - b.top - b.height / 2, behavior: "smooth" });
};
