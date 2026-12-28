import Link from "next/link";
import {
  formatPeriod,
  getLocalInfoData,
  type LocalInfoItem,
} from "@/lib/local-info";

// 행사 카드 왼쪽에 크게 보여줄 날짜 정보를 뽑는 함수
function parseEventDate(startDate: string, endDate: string) {
  const [, startMonth, startDay] = startDate.split("-");
  const [, endMonth, endDay] = endDate.split("-");
  const startM = Number(startMonth);
  const endM = Number(endMonth);
  const endD = Number(endDay);

  return {
    month: `${startM}월`,
    day: startDay,
    sub: startDate === endDate ? "당일" : `~${endM}/${endD}`,
  };
}

// 간단한 아이콘 컴포넌트
function PinIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function CalendarIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

// 행사/축제 카드: 컴팩트 가로형 (왼쪽 큰 날짜, 오른쪽 제목·장소·요약)
function EventCard({ item }: { item: LocalInfoItem }) {
  const dateInfo = parseEventDate(item.startDate, item.endDate);

  return (
    <Link
      href="/blog"
      className="group flex h-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_4px_16px_-6px_rgba(15,41,74,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-[0_12px_28px_-10px_rgba(2,132,199,0.22)]"
    >
      {/* 왼쪽 날짜 박스 */}
      <div className="flex w-20 shrink-0 flex-col items-center justify-center bg-gradient-to-b from-sky-50 to-sky-100/80 px-2 py-3 text-center sm:w-[88px]">
        <span className="text-xs font-bold text-sky-700">
          {dateInfo.month}
        </span>
        <span className="mt-0.5 text-3xl leading-none font-extrabold tracking-tight text-sky-950 tabular-nums sm:text-[34px]">
          {dateInfo.day}
        </span>
        <span className="mt-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-sky-700 ring-1 ring-sky-200/80 tabular-nums">
          {dateInfo.sub}
        </span>
      </div>

      {/* 오른쪽 정보 영역 */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200/70">
              행사 · 축제
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
              {item.target}
            </span>
          </div>

          <h3 className="mt-1.5 truncate text-base font-bold tracking-tight text-slate-900 transition-colors group-hover:text-sky-700 sm:text-[17px]">
            {item.name}
          </h3>

          <p className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs font-medium text-slate-600">
            <PinIcon className="h-3.5 w-3.5 shrink-0 text-sky-500" />
            <span className="truncate">{item.location}</span>
          </p>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {item.summary}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px]">
          <span className="truncate text-slate-400 tabular-nums">
            {formatPeriod(item.startDate, item.endDate)}
          </span>
          <span className="shrink-0 font-bold text-sky-600 transition-transform group-hover:translate-x-0.5">
            자세히 보기 →
          </span>
        </div>
      </div>
    </Link>
  );
}

// 지원금/혜택 카드: 선명한 초록 테두리 + 대상 강조 + 컴팩트 레이아웃
function BenefitCard({ item }: { item: LocalInfoItem }) {
  return (
    <Link
      href="/blog"
      className="group flex h-full flex-col justify-between gap-3 rounded-2xl border-2 border-[#03C75A] bg-white p-4 shadow-[0_4px_16px_-6px_rgba(3,199,90,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_rgba(3,199,90,0.28)] sm:p-4.5"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F8EF] px-2.5 py-0.5 text-[11px] font-bold text-[#028E40]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#03C75A]" />
            지원금 · 혜택
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 tabular-nums">
            <CalendarIcon className="h-3 w-3" />
            {formatPeriod(item.startDate, item.endDate)}
          </span>
        </div>

        <h3 className="mt-2 truncate text-base font-bold tracking-tight text-slate-900 transition-colors group-hover:text-[#028E40] sm:text-[17px]">
          {item.name}
        </h3>

        {/* 대상자 강조 배지 */}
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-[#E8F8EF]/90 px-3 py-2 ring-1 ring-inset ring-emerald-200/70">
          <span className="shrink-0 rounded-md bg-[#03C75A] px-1.5 py-0.5 text-[11px] font-bold text-white">
            대상
          </span>
          <span className="truncate text-sm font-bold text-[#065F2D]">
            {item.target}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {item.summary}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-emerald-50 pt-2.5 text-[11px]">
        <span className="inline-flex min-w-0 items-center gap-1 text-slate-500">
          <PinIcon className="h-3.5 w-3.5 shrink-0 text-[#03C75A]" />
          <span className="truncate">{item.location}</span>
        </span>
        <span className="shrink-0 font-bold text-[#028E40] transition-transform group-hover:translate-x-0.5">
          자세히 보기 →
        </span>
      </div>
    </Link>
  );
}

export default function Home() {
  const data = getLocalInfoData();
  const events = data.items.filter((item) => item.category === "행사");
  const benefits = data.items.filter((item) => item.category === "혜택");

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F6FA]">
      {/* 1. 슬림하고 세련된 하늘색 배너 */}
      <header className="relative overflow-hidden bg-gradient-to-r from-[#0EA5E9] via-[#38BDF8] to-[#60A5FA] text-white shadow-sm">
        {/* 배경 빛 장식 */}
        <div
          className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-white/20 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-sky-200/30 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto flex max-w-5xl flex-col gap-3 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              {data.region} 생활 정보 블로그
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight drop-shadow-xs sm:text-4xl">
              우리 동네 소식통
            </h1>
            <p className="mt-1 text-sm font-medium text-sky-50/95">
              이번 달 지역 행사·축제와 놓치기 쉬운 지원금 혜택을 한눈에 확인하세요.
            </p>
          </div>

          {/* 우측 요약 배지 */}
          <div className="flex shrink-0 items-center gap-2">
            <a
              href="#events"
              className="rounded-xl bg-white/20 px-3.5 py-2 text-center backdrop-blur-sm transition-colors hover:bg-white/30"
            >
              <span className="block text-[10px] font-medium text-sky-50">
                행사·축제
              </span>
              <span className="block text-base leading-tight font-extrabold tabular-nums">
                {events.length}건
              </span>
            </a>
            <a
              href="#benefits"
              className="rounded-xl bg-white/20 px-3.5 py-2 text-center backdrop-blur-sm transition-colors hover:bg-white/30"
            >
              <span className="block text-[10px] font-medium text-sky-50">
                지원금·혜택
              </span>
              <span className="block text-base leading-tight font-extrabold tabular-nums">
                {benefits.length}건
              </span>
            </a>
          </div>
        </div>
      </header>

      {/* 슬림 고정 카테고리 탭 바 */}
      <nav
        aria-label="카테고리 메뉴"
        className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 sm:px-6">
          <div className="flex items-center gap-5 text-xs font-bold sm:gap-6 sm:text-sm">
            <a
              href="#"
              className="border-b-2 border-[#03C75A] py-2.5 text-slate-900"
            >
              전체{" "}
              <span className="ml-0.5 text-[#03C75A] tabular-nums">
                {data.items.length}
              </span>
            </a>
            <a
              href="#events"
              className="border-b-2 border-transparent py-2.5 text-slate-500 transition-colors hover:text-sky-700"
            >
              행사/축제{" "}
              <span className="ml-0.5 text-sky-600 tabular-nums">
                {events.length}
              </span>
            </a>
            <a
              href="#benefits"
              className="border-b-2 border-transparent py-2.5 text-slate-500 transition-colors hover:text-[#028E40]"
            >
              지원금/혜택{" "}
              <span className="ml-0.5 text-[#028E40] tabular-nums">
                {benefits.length}
              </span>
            </a>
            <Link
              href="/blog"
              className="border-b-2 border-transparent py-2.5 text-slate-500 transition-colors hover:text-sky-700"
            >
              블로그
            </Link>
          </div>
          <span className="hidden text-[11px] font-medium text-slate-400 tabular-nums sm:inline">
            업데이트 {data.lastUpdated.replaceAll("-", ".")}
          </span>
        </div>
      </nav>

      {/* 본문 영역: 상하 여백을 줄여 한 화면에 알차게 배치 */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-7 px-5 py-5 sm:px-6 sm:py-6">
        {/* 2. 이번 달 행사/축제 카드 목록 (2열 컴팩트 그리드) */}
        <section
          id="events"
          aria-labelledby="events-heading"
          className="scroll-mt-14"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-sky-500" />
              <h2
                id="events-heading"
                className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg"
              >
                이번 달 행사/축제
              </h2>
            </div>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-200/70 tabular-nums">
              {events.length}건
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {events.map((item) => (
              <EventCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* 3. 지원금/혜택 정보 카드 목록 (2열 컴팩트 그리드) */}
        <section
          id="benefits"
          aria-labelledby="benefits-heading"
          className="scroll-mt-14"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-[#03C75A]" />
              <h2
                id="benefits-heading"
                className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg"
              >
                지원금/혜택 정보
              </h2>
            </div>
            <span className="rounded-full bg-[#E8F8EF] px-2.5 py-0.5 text-xs font-semibold text-[#028E40] ring-1 ring-inset ring-emerald-200/70 tabular-nums">
              {benefits.length}건
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {benefits.map((item) => (
              <BenefitCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      </main>

      {/* 4. 슬림 푸터 */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-1.5 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <span className="font-bold text-slate-800">우리 동네 소식통</span> ·
            데이터 출처: {data.source}
          </p>
          <p className="tabular-nums">
            마지막 업데이트:{" "}
            <time dateTime={data.lastUpdated}>
              {data.lastUpdated.replaceAll("-", ".")}
            </time>
            <span className="ml-2 text-slate-400">(예시 데이터 표시 중)</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
