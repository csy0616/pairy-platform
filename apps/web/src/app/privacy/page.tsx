// 개인정보처리방침 초안: 실제 코드가 저장하는 것만 적음. 저장하는 항목이 바뀌면 여기도 같이 고치기
import type { Metadata } from "next";
import { CONTACT_EMAIL, EFFECTIVE_DATE, OPERATOR } from "@/lib/legal";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "개인정보처리방침 · Pairy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="개인정보처리방침"
      updated={EFFECTIVE_DATE}
      sections={[
        {
          title: "모으는 정보",
          body: (
            <ul>
              <li>가입할 때: 이메일, 비밀번호(암호화되어 저장), 이름, 아이디, 관심 태그</li>
              <li>직접 적은 것: 소속, 소개, 인스타그램 · 비핸스 · 포트폴리오 주소</li>
              <li>키링에서: 걸음 수, 낙상 감지 시각, 다른 키링과 맞댄 기록, 마지막 연결 시각</li>
              <li>사진: 앱에서 찍거나 고른 사진과 꾸미기 전 원본, 같이 찍은 친구</li>
              <li>소셜: 프로필 사진, 피드와 포트폴리오에 올린 글, 좋아요와 댓글, 친구에게 붙인 이름 · 사진 · 메모</li>
              <li>위치: 낙상 · 도움 요청 알림이 진행되는 동안의 휴대폰 위치</li>
              <li>알림을 켰을 때: 알림을 보내기 위한 기기 토큰</li>
            </ul>
          ),
        },
        {
          title: "쓰는 곳",
          body: <p>걸음 기록, 친구와 팸 기능, 사진 앨범과 스티커북, 피드와 포트폴리오, 넘어졌을 때 보호자에게 알리는 데에만 써요. 광고에 쓰거나 팔지 않아요.</p>,
        },
        {
          title: "다른 사람에게 보이는 정보",
          body: (
            <ul>
              <li>이름 · 아이디 · 태그 · 명함과 대표 사진 · 프로필 사진: 로그인한 사용자 (차단한 사람 제외)</li>
              <li>같이 찍은 사진: 찍은 사람과 같이 찍은 친구, 스티커북에 붙이면 그 팸의 멤버</li>
              <li>피드와 포트폴리오: 올릴 때 고른 대로 친구만 또는 로그인한 사용자 (차단한 사람 제외)</li>
              <li>친구에게 붙인 이름 · 사진 · 메모: 나만</li>
              <li>꾸미기 전 원본 사진: 찍은 사람만</li>
              <li>낙상 알림과 위치: 설정에서 고른 팸 멤버와 친구</li>
            </ul>
          ),
        },
        {
          title: "얼굴 보정",
          body: <p>눈 · 피부 보정과 배경 바꾸기는 휴대폰 안에서만 계산해요. 얼굴 특징 정보를 만들어 저장하거나 서버로 보내지 않아요. 계산에 필요한 프로그램 파일은 jsDelivr와 Google 서버에서 내려받아요.</p>,
        },
        {
          title: "보관과 삭제",
          body: <p>계정을 지우면 프로필, 걸음, 친구, 알림, 키링, 사진, 글과 댓글 기록을 바로 지워요. 설정 › 계정 · 개인정보에서 직접 지울 수 있고, 내 데이터를 파일로 받을 수도 있어요. 신고 기록은 누가 신고했는지를 지운 채 남을 수 있어요.</p>,
        },
        {
          title: "맡기는 곳",
          body: <p>데이터 저장과 로그인은 Supabase, 웹 서비스는 Vercel, 앱 알림은 Expo와 Apple · Google의 알림 서비스를 써요.</p>,
        },
        { title: "만 14세 미만", body: <p>만 14세 미만은 가입할 수 없어요.</p> },
        {
          title: "문의",
          body: (
            <p>
              {OPERATOR} · {CONTACT_EMAIL}
            </p>
          ),
        },
      ]}
    />
  );
}
