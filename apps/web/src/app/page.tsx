// 09_landing_desktop_1 랜딩 (로그인 없이 볼 수 있음, proxy 공개 경로)
//  - 공통 레이아웃이 화면 폭을 430px(폰)로 묶어서, 랜딩은 fixed 로 전체 화면을 덮어 넓게 보여 줌
//  - 시작하기 -> /start (이미 로그인했으면 proxy 가 /home 으로 보냄)
//  - 폰 폭에서도 한 줄로 쌓여서 보이게 반응형

import Link from "next/link";
import { Collage } from "@/components/Collage";
import { KeyringStage } from "@/components/KeyringStage";

const FEATURES = [
  { title: "NFC 명함 교환", desc: "키링을 폰에 살짝 대면 내 명함과 포트폴리오가 바로 전달돼요." },
  { title: "그룹 만들기", desc: "친구 번호를 입력하면 같은 그룹으로 묶이고 초대 링크로 공유해요." },
  { title: "포토 포트폴리오", desc: "사진과 작업물을 모아 나만의 프로필 페이지로 친구와 나눠요." },
  { title: "안전 알림", desc: "낙상이 감지되면 10초 뒤 그룹에 알림이 가요. 괜찮다면 바로 취소!" },
];

const STEPS = [
  { title: "키링 연결하기", desc: "키링 전원을 켜고 앱의 '내 기기'에서 등록해요." },
  { title: "NFC 태그하기", desc: "친구 키링을 폰 뒷면에 대면 명함이 서로 교환돼요." },
  { title: "우리 그룹 만들기", desc: "번호를 입력하면 같은 그룹으로 묶이고, 링크로 공유해요." },
];

function Logo() {
  return (
    <span className="logo-text text-[40px] leading-none">Pairy</span>
  );
}

export default function Landing() {
  return (
    <div className="fixed inset-0 z-40 overflow-x-hidden overflow-y-auto">
      <div className="pairy-bg" />
      <div className="mx-auto max-w-[1120px] px-5 pb-12 sm:px-8">
        <nav className="nav-bar sticky top-0 z-10 flex h-16 items-center">
          <Logo />
          <div className="ml-auto hidden items-center gap-10 text-[15px] font-bold text-ink-2 md:flex">
            <a href="#features">기능</a>
            <a href="#fam">그룹</a>
            <a href="#how">사용 방법</a>
          </div>
          <Link href="/start" className="grad-primary ml-auto flex h-11 items-center px-6 text-[15px] font-semibold md:ml-10">
            시작하기
          </Link>
        </nav>

        <section className="grid items-center gap-14 pt-14 lg:grid-cols-[1fr_auto] lg:pt-20">
          <div>
            <h1 className="text-[40px] leading-[1.2] font-bold tracking-[-0.04em] sm:text-[56px]">
              키링을 맞대면
              <br />
              친구가 돼요
            </h1>
            <p className="mt-6 text-[16px] leading-relaxed text-ink-2 sm:text-[17px]">
              같이 찍은 사진으로 학생증, 티켓, 다이어리를 꾸미고
              <br className="hidden sm:block" /> 넘어지면 우리 그룹이 제일 먼저 알아요.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/start" className="grad-primary key-lg px-8 py-4 text-[16px] font-semibold">
                웹으로 시작하기
              </Link>
              <a href="#keyring" className="key key-lg px-8 py-4 text-[16px] font-semibold">
                키링 알아보기
              </a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[420px] lg:w-[420px]">
            <Collage scene="landing" />
          </div>
        </section>

        <section id="keyring" className="grid scroll-mt-20 items-center gap-6 pt-20 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="text-[28px] font-bold tracking-[-0.04em] sm:text-[34px]">가방에 다는 페어리</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-ink-2">
              걸음을 세고, 친구와 맞대면 명함을 주고받고, 넘어지면 그룹에 알려요.
              <br /> 마음에 드는 모양을 골라 끌거나 눌러 보세요.
            </p>
          </div>
          <KeyringStage />
        </section>

        <section id="features" className="scroll-mt-20 pt-24">
          <h2 className="text-[28px] font-bold tracking-[-0.04em] sm:text-[34px]">Pairy로 하는 것</h2>
          <dl className="mt-6 border-t border-ink/10">
            {FEATURES.map((f) => (
              <div key={f.title} className="grid gap-1 border-b border-ink/10 py-6 md:grid-cols-[280px_1fr] md:items-baseline">
                <dt className="text-[20px] font-bold">{f.title}</dt>
                <dd className="text-[16px] leading-relaxed text-ink-2">{f.desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="how" className="scroll-mt-20 pt-20">
          <h2 className="text-[28px] font-bold tracking-[-0.04em] sm:text-[34px]">처음 쓸 때</h2>
          <ol className="mt-6 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="text-[15px] font-bold tabular-nums text-violet">{i + 1}</span>
                <h3 className="mt-1 text-[18px] font-bold">{s.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{s.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="fam" className="dots-soft relative mt-20 scroll-mt-24 px-6 py-16 text-center">
          <h2 className="text-[28px] font-bold tracking-[-0.04em] sm:text-[34px]">지금 우리 그룹 만들어 볼까요?</h2>
          <p className="mt-2 text-[15px]">번호만 입력하면 바로 시작돼요.</p>
          <Link href="/start" className="grad-primary key-lg mt-6 inline-block px-8 py-4 text-[16px] font-semibold">
            웹으로 시작하기
          </Link>
        </section>

        <footer className="pt-10 text-[13px] text-sub">Pairy 키링, 피지컬 AI 프로젝트.{" "}
          <Link href="/terms" className="underline">
            이용약관
          </Link>{" "}
          ·{" "}
          <Link href="/privacy" className="underline">
            개인정보처리방침
          </Link>
        </footer>
      </div>
    </div>
  );
}
