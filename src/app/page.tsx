import Link from "next/link";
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

  // 유효한 최신 정보가 좌측 상단에 먼저 오도록 정렬
  const benefits = sortLocalInfoItems(
    data.items.filter((item) => item.category === "혜택"),
    today,
  );
  const events = sortLocalInfoItems(
    data.items.filter((item) => item.category === "행사"),
    today,
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7F8]">
      {/* 1. 담백하고 연한 연두색 → 하늘색 그라데이션 배너 */}
      <header className="relative overflow-hidden border-b border-[#D1E5E3] bg-gradient-to-r from-[#DCF0DE] via-[#E5F2EC] to-[#D6ECF9] text-[#1C383B]">
        <div
          className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-white/35 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-white/30 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto flex max-w-5xl flex-col gap-3 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/60 px-2.5 py-0.5 text-[11px] font-semibold text-[#2C5A52]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#5AA86A]" />
              {data.region} 생활 정보 블로그
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#163438] sm:text-4xl">
              ajoa 소식통
            </h1>
            <p className="mt-1 text-sm font-medium text-[#36565C]">
              놓치기 쉬운 지원금 혜택과 이번 달 지역 행사·축제를 한눈에
              확인하세요.
            </p>
          </div>

          {/* 우측 요약 배지 (지원금/혜택 좌측, 행사/축제 우측) */}
          <div className="flex shrink-0 items-center gap-2">
            <a
              href="#benefits"
              className="rounded-xl border border-[#C3DFC7] bg-white/75 px-3.5 py-2 text-center shadow-xs transition-colors hover:bg-white"
            >
              <span className="block text-[10px] font-semibold text-[#2F6A3B]">
                지원금·혜택
              </span>
              <span className="block text-base leading-tight font-extrabold text-[#1E4A28] tabular-nums">
                {benefits.length}건
              </span>
            </a>
            <a
              href="#events"
              className="rounded-xl border border-[#C0DAEC] bg-white/75 px-3.5 py-2 text-center shadow-xs transition-colors hover:bg-white"
            >
              <span className="block text-[10px] font-semibold text-[#22628F]">
                행사·축제
              </span>
              <span className="block text-base leading-tight font-extrabold text-[#164262] tabular-nums">
                {events.length}건
              </span>
            </a>
          </div>
        </div>
      </header>

      {/* 슬림 고정 카테고리 탭 바: 전체 → 지원금/혜택 → 행사/축제, 블로그 N(별도 연결) */}
      <nav
        aria-label="카테고리 메뉴"
        className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold sm:gap-6 sm:text-sm">
            <a
              href="#"
              className="border-b-2 border-[#4E965E] py-2.5 text-slate-900"
            >
              전체{" "}
              <span className="ml-0.5 text-[#3B824B] tabular-nums">
                {data.items.length}
              </span>
            </a>
            <a
              href="#benefits"
              className="border-b-2 border-transparent py-2.5 text-slate-600 transition-colors hover:text-[#286336]"
            >
              지원금/혜택{" "}
              <span className="ml-0.5 text-[#3B824B] tabular-nums">
                {benefits.length}
              </span>
            </a>
            <a
              href="#events"
              className="border-b-2 border-transparent py-2.5 text-slate-600 transition-colors hover:text-[#1E608D]"
            >
              행사/축제{" "}
              <span className="ml-0.5 text-[#2D76A8] tabular-nums">
                {events.length}
              </span>
            </a>
            <Link
              href="/blog"
              className="border-b-2 border-transparent py-2.5 text-[11px] font-normal text-slate-500 transition-colors hover:text-slate-800"
            >
              , 블로그 <span className="tabular-nums">{postCount}</span>(별도
              연결)
            </Link>
          </div>
          <span className="py-1 text-[11px] font-medium text-slate-500 tabular-nums sm:py-0">
            업데이트 {updatedText}
          </span>
        </div>
      </nav>

      {/* 본문 영역: 검색/필터 + 마감 임박 배지 + 지난 정보 접어두기 */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-5 sm:px-6 sm:py-6">
        <HomeInfoBoard benefits={benefits} events={events} today={today} />
      </main>

      {/* 슬림 푸터 */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-1.5 px-5 py-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <span className="font-bold text-slate-900">ajoa 소식통</span> ·
            데이터 출처: {data.source}
          </p>
          <p className="tabular-nums">
            마지막 업데이트:{" "}
            <time dateTime={latestUpdatedIso}>{updatedText}</time>
          </p>
        </div>
      </footer>
    </div>
  );
}
