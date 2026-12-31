import type { Metadata } from "next";
import Link from "next/link";
import SecondaryHeaderNav from "@/components/SecondaryHeaderNav";

export const metadata: Metadata = {
  title: "개인정보처리방침 | ajoa 소식통",
  description:
    "ajoa 소식통의 개인정보 처리 원칙과 개선의견 접수 및 외부 링크 이용 안내입니다.",
  alternates: {
    canonical: "/privacy/",
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "ajoa 소식통",
    title: "개인정보처리방침 | ajoa 소식통",
    description:
      "ajoa 소식통의 개인정보 처리 원칙과 개선의견 접수 및 외부 링크 이용 안내입니다.",
    url: "/privacy/",
    images: ["/og-image.jpg"],
  },
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7F8]">
      <header className="border-b border-[#D1E5E3] bg-gradient-to-r from-[#DCF0DE] via-[#E5F2EC] to-[#D6ECF9] text-[#1C383B]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:px-6">
          <Link
            href="/"
            className="text-base font-extrabold tracking-tight text-[#163438] hover:opacity-85 sm:text-lg"
          >
            ajoa 소식통
          </Link>
          <SecondaryHeaderNav />
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-4 sm:px-6">
        <article className="space-y-4 rounded-2xl border border-[#B8D7ED] border-t-4 border-t-[#3A84B5] bg-white p-5 shadow-[0_4px_18px_-8px_rgba(30,55,75,0.10)] sm:p-6">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#DFEFFA] px-2.5 py-0.5 text-xs font-bold text-[#1D5F8A] ring-1 ring-inset ring-[#C1DFEF]">
              이용 안내
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              개인정보처리방침
            </h1>
            <p className="mt-2 text-xs font-medium text-slate-500">
              시행일: 2026년 12월 30일
            </p>
          </div>

          <section className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-lg font-bold text-slate-900">
              1. 개인정보를 수집하지 않습니다
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              <strong>ajoa 소식통</strong>은 회원가입, 로그인, 결제 기능이
              없는 정적 정보 안내 사이트입니다. 이름, 주민등록번호, 전화번호,
              이메일 등 방문자의 개인정보를 자체 서버에 수집하거나 저장하지
              않습니다.
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-lg font-bold text-slate-900">
              2. 개선의견 접수 시 안내
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              홈페이지 하단의 개선의견 입력창은 <strong>Google 설문지</strong>
              와 <strong>Google 스프레드시트</strong>를 통해 운영되며, 이름이나
              연락처 없이 <strong>분류와 의견 내용</strong>만 접수합니다.
              제출된 의견은{" "}
              <Link
                href="/feedback"
                className="font-semibold text-[#1E608D] underline underline-offset-2"
              >
                개선의견 현황 페이지
              </Link>
              에 공개될 수 있으므로, 입력 시 본인이나 타인의 개인정보(전화번호,
              주소, 계좌번호 등)는 절대 적지 말아 주세요.
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-lg font-bold text-slate-900">
              3. 외부 사이트 링크 안내
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              각 정보 카드의 공식 안내 링크를 누르면 정부24 등 외부 기관
              홈페이지로 이동합니다. 외부 사이트 이용 시에는 해당 기관의
              개인정보처리방침이 적용됩니다.
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-lg font-bold text-slate-900">
              4. 방문 통계 및 방침 변경 안내
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              본 사이트는 방문자 수와 페이지 조회 수 등 기본 이용 통계를
              확인하기 위해 쿠키나 개인 식별 정보를 저장하지 않는{" "}
              <strong>Cloudflare Web Analytics</strong>를 사용합니다. 향후
              광고 서비스 등이 도입될 경우, 시행 전에 본 페이지를 통해 명확히
              안내하고 업데이트하겠습니다.
            </p>
          </section>

          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5">
            <Link
              href="/"
              className="rounded-xl bg-[#1E608D] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#174E73]"
            >
              홈으로 돌아가기
            </Link>
            <Link
              href="/about"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              사이트 소개
            </Link>
          </div>
        </article>
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-slate-500 sm:px-6">
          <p className="font-bold text-slate-900">ajoa 소식통</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/about" className="hover:text-slate-900">
              사이트 소개
            </Link>
            <Link href="/privacy" className="font-semibold text-slate-700">
              개인정보처리방침
            </Link>
            <Link href="/feedback" className="hover:text-slate-900">
              개선의견 현황
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
