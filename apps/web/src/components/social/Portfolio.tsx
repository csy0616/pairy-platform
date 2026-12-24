"use client";

// 명함을 누르면 펼쳐지는 포트폴리오. 어디에 내도 되게 테마와 상관없이 흰 바탕 · 검은 글자만 쓰고, PDF 로 저장할 수 있음

import Link from "next/link";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { behanceUrl, cardUrl, instagramUrl, prettyUrl } from "@/lib/format";
import { linkLabel, splitStack } from "@/lib/portfolio";
import { copyText } from "@/lib/device";
import type { Card, Post } from "@/lib/types";
import { useToast } from "@/components/ui";

const year = (iso: string) => iso.slice(0, 4);

export function Portfolio({ card, works, isMe, onClose }: { card: Card; works: Post[]; isMe: boolean; onClose: () => void }) {
  const toast = useToast();
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = before;
      removeEventListener("keydown", key);
    };
  }, [onClose]);
  const links = [
    card.portfolio_url && { label: linkLabel(card.portfolio_url), value: prettyUrl(card.portfolio_url), href: card.portfolio_url },
    card.behance && { label: "Behance", value: card.behance, href: behanceUrl(card.behance) },
    card.instagram && { label: "Instagram", value: `@${card.instagram}`, href: instagramUrl(card.instagram) },
  ].filter((l) => !!l);

  /** PDF 파일 이름이 되도록 제목을 잠깐 바꿈 */
  const print = () => {
    const title = document.title;
    document.title = `${card.nickname} 포트폴리오`;
    addEventListener("afterprint", () => (document.title = title), { once: true });
    window.print();
  };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${card.nickname}의 포트폴리오`} className="folio">
      <div className="folio-bar">
        <button onClick={onClose}>닫기</button>
        <span className="flex-1" />
        <button onClick={async () => toast((await copyText(cardUrl(card.friend_code, "link"))) ? "명함 링크를 복사했어요" : "복사하지 못했어요")}>링크 복사</button>
        <button onClick={print}>PDF로 저장</button>
      </div>
      <div className="folio-page">
        <header>
          <h1>{card.nickname}</h1>
          {card.affiliation && <p className="folio-role">{card.affiliation}</p>}
          {card.bio && <p className="folio-bio">{card.bio}</p>}
        </header>

        {(links.length > 0 || card.tags.length > 0) && (
          <dl className="folio-facts">
            {links.map((l) => (
              <div key={l.label}>
                <dt>{l.label}</dt>
                <dd>
                  <a href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.value}
                  </a>
                </dd>
              </div>
            ))}
            {card.tags.length > 0 && (
              <div>
                <dt>키워드</dt>
                <dd>{card.tags.join(", ")}</dd>
              </div>
            )}
          </dl>
        )}

        <section>
          <h2>작업</h2>
          {works.length > 2 && (
            <ul className="folio-index">
              {works.map((w) => (
                <li key={w.id}>
                  <a href={`#work-${w.id}`} onClick={(e) => (e.preventDefault(), document.getElementById(`work-${w.id}`)?.scrollIntoView({ behavior: "smooth" }))}>
                    <span>{w.title ?? "제목 없는 작업"}</span>
                    <time dateTime={w.created_at}>{year(w.created_at)}</time>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {works.map((w) => {
            const { text, stack } = splitStack(w.caption);
            return (
              <article key={w.id} id={`work-${w.id}`}>
                {w.photos.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p.id} src={p.url} alt={`${w.title ?? "작업"} 화면`} style={{ aspectRatio: p.width / p.height }} />
                ))}
                <div>
                  <h3>{w.title ?? "제목 없는 작업"}</h3>
                  {text && <p>{text}</p>}
                  <dl>
                    {stack.length > 0 && (
                      <div>
                        <dt>기술</dt>
                        <dd>{stack.join(", ")}</dd>
                      </div>
                    )}
                    <div>
                      <dt>연도</dt>
                      <dd>{year(w.created_at)}</dd>
                    </div>
                    {w.link && (
                      <div>
                        <dt>{linkLabel(w.link, "링크")}</dt>
                        <dd>
                          <a href={w.link} target="_blank" rel="noopener noreferrer">
                            {prettyUrl(w.link)}
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              </article>
            );
          })}
          {works.length === 0 && <p className="folio-empty">{isMe ? "아직 올린 작업이 없어요. 화면 캡처 한 장과 짧은 설명이면 충분해요." : "아직 올린 작업이 없어요."}</p>}
          {isMe && (
            <div className="folio-own">
              <Link href="/post/new?kind=work">작업 올리기</Link>
              <Link href="/card/edit">소개와 링크 고치기</Link>
            </div>
          )}
        </section>
      </div>
    </div>,
    document.body,
  );
}
