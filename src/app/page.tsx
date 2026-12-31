import Link from "next/link";
import FontScaleToggle from "@/components/FontScaleToggle";
import HomeInfoBoard from "@/components/HomeInfoBoard";
import {
  formatUpdatedAt,
  getLatestUpdatedIso,
  getLocalInfoData,
  getTodayKST,
  sortLocalInfoItems,
} from "@/lib/local-info";
import { getAllPosts } from "@/lib/posts";

export default function Home() {
  const data = getLocalInfoData();
  const today = getTodayKST();
  const latestUpdatedIso = getLatestUpdatedIso(data.lastUpdated);
  const updatedText = formatUpdatedAt(latestUpdatedIso);
  const postCount = getAllPosts().length;

  const benefits = sortLocalInfoItems(
    data.items.filter((item) => item.category === "혜택"),
    today,
  );
  const events = sortLocalInfoItems(
    data.items.filter(
      (item) => item.category === "행사" || item.category === "교육",
    ),
    today,
  );

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ajoa 소식통",
    url: "https://ajoa.pages.dev/",
    inLanguage: "ko-KR",
    description:
      "성남시·경기도·서울시·전국민의 지원금·혜택 정보와 생활 소식을 한눈에 확인하는 ajoa 소식통입니다.",
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7F8]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* 상단 타이틀 영역: 담백한 연두 → 하늘 그라데이션 + 우측 요약 배지 3개 + 우측 하단 업데이트 시각 */}
      <header className="relative overflow-hidden border-b border-[#D1E5E3] bg-gradient-to-r from-[#DCF0DE] via-[#E5F2EC] to-[#D6ECF9] text-[#1C383B]">
        <div
          className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-white/35 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-white/30 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto flex max-w-5xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/60 px-2.5 py-0.5 text-[11px] font-semibold text-[#2C5A52]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#5AA86A]" />
              성남 · 경기 · 전국 생활 정보
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#163438] sm:text-4xl">
              ajoa 소식통
            </h1>
            <p className="mt-1 text-sm font-medium text-[#36565C]">
              ~2.2(화)까지 개선의견 입력하시면, 반영·보완하여 3.1(월) 오후 1시에
              1차 오픈 하겠습니다.
            </p>
          </div>

          {/* 우측: 요약 배지 3개(지원금·혜택 / 교육·신청 / 블로그) + 우측 하단 업데이트 시각 */}
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex shrink-0 items-center gap-2">
              <a
                href="#benefits"
                className="min-w-[76px] rounded-xl border border-[#B8DBBD] bg-[#EEF7EF] px-3 py-2 text-center shadow-xs transition-colors hover:bg-[#E2F2E4]"
              >
                <span className="block text-[10px] font-semibold text-[#2B6436]">
                  지원금·혜택
                </span>
                <span className="block text-base leading-tight font-extrabold text-[#1E4A28] tabular-nums">
                  {benefits.length}건
                </span>
              </a>
              <a
                href="#events"
                className="min-w-[76px] rounded-xl border border-[#B8D7ED] bg-[#ECF5FC] px-3 py-2 text-center shadow-xs transition-colors hover:bg-[#DFEFFA]"
              >
                <span className="block text-[10px] font-semibold text-[#1F5E8A]">
                  교육·신청
                </span>
                <span className="block text-base leading-tight font-extrabold text-[#164262] tabular-nums">
                  {events.length}건
                </span>
              </a>
              <Link
                href="/blog"
                className="min-w-[76px] rounded-xl border border-[#DCC9B4] bg-[#F7F1E9] px-3 py-2 text-center shadow-xs transition-colors hover:bg-[#EFE5D8]"
              >
                <span className="block text-[10px] font-semibold text-[#6E4F35]">
                  블로그
                </span>
                <span className="block text-base leading-tight font-extrabold text-[#4E3520] tabular-nums">
                  {postCount}건
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <p className="text-[11px] font-medium text-[#3B5C61] tabular-nums">
                업데이트 <time dateTime={latestUpdatedIso}>{updatedText}</time>
              </p>
              <FontScaleToggle />
            </div>
          </div>
        </div>
      </header>

      {/* 본문: 중복 메뉴 바 없이 바로 검색·조회 범위 + 3줄 요약 카드 */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-5 sm:px-6 sm:py-6">
        <HomeInfoBoard benefits={benefits} events={events} today={today} />
      </main>

      {/* 슬림 푸터 */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>
              <span className="font-bold text-slate-900">ajoa 소식통</span> ·
              데이터 출처: {data.source}
            </p>
            <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
              |
            </span>
            <nav className="flex flex-wrap items-center gap-3" aria-label="사이트 안내 메뉴">
              <Link href="/about" className="hover:text-slate-900 hover:underline">
                사이트 소개
              </Link>
              <Link href="/privacy" className="hover:text-slate-900 hover:underline">
                개인정보처리방침
              </Link>
              <Link href="/feedback" className="hover:text-slate-900 hover:underline">
                개선의견 현황
              </Link>
            </nav>
          </div>
          <p className="tabular-nums">
            마지막 업데이트:{" "}
            <time dateTime={latestUpdatedIso}>{updatedText}</time>
          </p>
        </div>
      </footer>
    </div>
  );
}
