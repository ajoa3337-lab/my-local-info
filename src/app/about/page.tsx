import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "사이트 소개 | ajoa 소식통",
  description:
    "성남시·경기도·서울시·전국민 생활 지원금과 혜택 정보를 쉽고 빠르게 정리하는 ajoa 소식통의 운영 원칙과 데이터 출처를 안내합니다.",
  alternates: {
    canonical: "/about/",
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "ajoa 소식통",
    title: "사이트 소개 | ajoa 소식통",
    description:
      "성남시·경기도·서울시·전국민 생활 지원금과 혜택 정보를 쉽고 빠르게 정리하는 ajoa 소식통의 운영 원칙과 데이터 출처를 안내합니다.",
    url: "/about/",
  },
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7F8]">
      <header className="border-b border-[#D1E5E3] bg-gradient-to-r from-[#DCF0DE] via-[#E5F2EC] to-[#D6ECF9] text-[#1C383B]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
          <Link
            href="/"
            className="text-base font-extrabold tracking-tight text-[#163438] hover:opacity-85 sm:text-lg"
          >
            ajoa 소식통
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/80 bg-white/75 px-3 py-1 text-xs font-semibold text-[#1C383B] transition-colors hover:bg-white"
          >
            ← 홈으로
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-6 sm:px-6">
        <article className="space-y-6 rounded-2xl border border-[#C3DFC7] border-t-4 border-t-[#5AA86A] bg-white p-6 shadow-[0_6px_24px_-8px_rgba(30,55,75,0.10)] sm:p-8">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#EAF5EC] px-2.5 py-0.5 text-xs font-bold text-[#286336] ring-1 ring-inset ring-[#C0E1C6]">
              운영 안내
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              ajoa 소식통 소개
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              흩어져 있는 공공 지원금과 생활 혜택을 방문하시는 분이 한눈에
              쉽고 편하게 확인하실 수 있도록 정리하는 생활 정보 사이트입니다.
            </p>
          </div>

          <section className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-lg font-bold text-slate-900">
              1. 제공하는 정보 범위
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
              <li>
                <strong>지원금·혜택(홈)</strong>: 성남시청, 경기도청,
                서울특별시(본청 전체 사업 —{" "}
                <span className="font-semibold text-[#9A5B00]">
                  서울특별시민만 대상
                </span>{" "}
                별도 표시), 그리고 전국민 대상 중앙부처·공공기관의 실생활
                혜택을 우선 선별해 제공합니다.
              </li>
              <li>
                <strong>개인 블로그</strong>: 운영자의 관심사와 생활에 도움이
                되는 후기·정리 글은 별도의 블로그 메뉴에서 나누어 제공합니다.
              </li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-lg font-bold text-slate-900">
              2. 데이터 출처 및 업데이트 방식
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
              <li>
                <strong>공식 출처</strong>: 공공데이터포털(
                <a
                  href="https://www.data.go.kr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#1E608D] underline underline-offset-2"
                >
                  data.go.kr
                </a>
                ) 및 정부24(보조금24) 공식 공개 데이터를 기반으로 수집합니다.
              </li>
              <li>
                <strong>자동 업데이트</strong>: 매일 오전 7시(한국 시간)에
                새로운 공고를 자동으로 확인하고, 보기 쉬운 3줄 요약 카드로
                정리해 반영합니다.
              </li>
              <li>
                <strong>안내 및 유의사항</strong>: 본 사이트는 공식 정부
                기관이 아닌 개인이 운영하는 정보 안내 사이트입니다. 지원
                금액·대상·신청 기간은 관계 기관 사정으로 변경될 수 있으므로,
                실제 신청 전에는 반드시 각 카드의{" "}
                <strong>공식 안내 링크와 담당 기관 전화번호</strong>로 최종
                확인해 주세요.
              </li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-lg font-bold text-slate-900">
              3. 개선의견 및 문의
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              홈페이지 하단의 <strong>개선의견 입력창</strong>을 통해 찾고 싶은
              정보나 불편한 점을 남겨 주시면 순차적으로 검토·반영합니다.
              접수된 의견과 처리 현황은{" "}
              <Link
                href="/feedback"
                className="font-semibold text-[#1E608D] underline underline-offset-2"
              >
                개선의견 현황 페이지
              </Link>
              에서 누구나 확인하실 수 있습니다.
            </p>
          </section>

          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5">
            <Link
              href="/"
              className="rounded-xl bg-[#3C8350] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#2F6A3B]"
            >
              지원금·혜택 보러가기
            </Link>
            <Link
              href="/privacy"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              개인정보처리방침
            </Link>
          </div>
        </article>
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-slate-500 sm:px-6">
          <p className="font-bold text-slate-900">ajoa 소식통</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/about" className="font-semibold text-slate-700">
              사이트 소개
            </Link>
            <Link href="/privacy" className="hover:text-slate-900">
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
