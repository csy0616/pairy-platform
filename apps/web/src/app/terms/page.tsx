import type { Metadata } from "next";
import { CONTACT_EMAIL, EFFECTIVE_DATE, OPERATOR } from "@/lib/legal";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "이용약관 · Pairy" };

export default function TermsPage() {
  return (
    <LegalPage
      title="이용약관"
      updated={EFFECTIVE_DATE}
      sections={[
        { title: "서비스", body: <p>Pairy는 키링과 함께 걸음을 기록하고, 친구와 명함 · 사진을 나누고, 넘어졌을 때 팸에게 알리는 서비스예요. {OPERATOR}이(가) 운영해요.</p> },
        {
          title: "낙상 알림의 한계",
          body: (
            <>
              <p>
                <b>Pairy는 의료기기나 긴급구조 서비스가 아니에요.</b> 키링 배터리, 휴대폰 연결, 인터넷, 알림 설정에 따라 감지나 전송이 안 될 수 있어요.
              </p>
              <p>위급할 때는 반드시 119에 직접 전화해 주세요.</p>
            </>
          ),
        },
        {
          title: "하면 안 되는 것",
          body: (
            <ul>
              <li>성적이거나 폭력적인 내용, 괴롭힘, 다른 사람 사칭</li>
              <li>허락받지 않은 다른 사람의 사진이나 개인정보를 올리는 것</li>
              <li>꾸미기용 카드를 진짜 신분증처럼 쓰는 것</li>
              <li>거짓 도움 요청으로 다른 사람을 놀라게 하는 것</li>
            </ul>
          ),
        },
        { title: "신고와 조치", body: <p>불쾌한 내용은 앱 안에서 신고하고 상대를 차단할 수 있어요. 확인한 뒤 내용을 지우거나 계정을 멈출 수 있어요.</p> },
        { title: "내가 올린 것", body: <p>사진과 글의 권리는 올린 사람에게 있어요. Pairy는 앱에서 보여 주는 데에만 써요.</p> },
        { title: "가입과 탈퇴", body: <p>만 14세 이상만 가입할 수 있어요. 설정에서 언제든 계정을 지울 수 있어요.</p> },
        { title: "문의", body: <p>{CONTACT_EMAIL}</p> },
      ]}
    />
  );
}
