"use client";

import { useMemo, useState } from "react";
import type { LocalInfoItem } from "@/lib/local-info";

type RegionFilter = "전체" | "성남" | "경기" | "전국";

// 날짜 보기 좋게 바꾸기 (예: 2026-04-05 → 2026.04.05)
function formatPeriod(startDate: string, endDate: string): string {
  const start = startDate.replaceAll("-", ".");
  const end = endDate.replaceAll("-", ".");
  return start === end ? start : `${start} ~ ${end}`;
}

// 종료일까지 남은 일수 계산
function getDaysRemaining(item: LocalInfoItem, today: string): number | null {
  const end = item.endDate.trim();
  if (!end || end === "상시" || !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
    return null;
  }
  const endTime = Date.parse(`${end}T00:00:00Z`);
  const todayTime = Date.parse(`${today}T00:00:00Z`);
  return Math.round((endTime - todayTime) / (1000 * 60 * 60 * 24));
}

function isExternalUrl(link: string): boolean {
  const trimmed = link.trim();
  return trimmed.startsWith("http://") || trimmed.startsWith("https://");
}

// 지역 필터 매칭
function matchesRegion(item: LocalInfoItem, region: RegionFilter): boolean {
  if (region === "전체") return true;
  const text = `${item.name} ${item.location} ${item.target} ${item.summary}`;
  if (region === "성남") return text.includes("성남") || text.includes("판교");
  if (region === "경기") return text.includes("경기");
  // "전국": 성남/판교/경기 특정 지역이 아닌 전국·공통 정책
  return (
    !text.includes("성남") &&
    !text.includes("판교") &&
    !text.includes("경기")
  );
}

// 행사 카드 왼쪽 날짜 정보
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

// 간단한 아이콘들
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

function SearchIcon({ className = "h-4 w-4" }: { className?: string }) {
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
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

// 마감 임박 배지 (0~7일 남은 경우 표시)
function DeadlineBadge({ daysLeft }: { daysLeft: number | null }) {
  if (daysLeft === null || daysLeft < 0 || daysLeft > 7) return null;
  const label = daysLeft === 0 ? "오늘 마감" : `D-${daysLeft} 마감임박`;

  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-[#FFF2E2] px-2 py-0.5 text-[10.5px] font-bold text-[#B85414] ring-1 ring-inset ring-[#F3CFA6] tabular-nums">
      {label}
    </span>
  );
}

// 공식 링크 여부에 따라 명확히 분리된 하단 액션 버튼
function CardActionLink({
  link,
  colorClass,
}: {
  link: string;
  colorClass: string;
}) {
  if (isExternalUrl(link)) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className={`shrink-0 font-bold transition-transform hover:translate-x-0.5 hover:underline ${colorClass}`}
      >
        공식 안내 보기 ↗
      </a>
    );
  }

  return (
    <span className="shrink-0 font-medium text-slate-400">
      공식 링크 준비 중
    </span>
  );
}

// 지원금/혜택 카드 (담백한 연두색 계열 통일, 만료 시 회색 + 우측 붉은 안내)
function BenefitCard({
  item,
  daysLeft,
  expired,
}: {
  item: LocalInfoItem;
  daysLeft: number | null;
  expired: boolean;
}) {
  return (
    <article
      className={`flex h-full flex-col justify-between gap-3 rounded-2xl border p-4 shadow-[0_4px_14px_-6px_rgba(30,60,45,0.10)] transition-all duration-200 hover:-translate-y-0.5 sm:p-4.5 ${
        expired
          ? "border-slate-300 bg-[#F1F3F5]"
          : "border-[#B8DBBD] bg-[#F2F9F3] hover:border-[#8BC796] hover:shadow-[0_10px_24px_-10px_rgba(74,143,89,0.22)]"
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${
                expired
                  ? "bg-slate-200/80 text-slate-600 ring-slate-300"
                  : "bg-[#E2F2E5] text-[#286336] ring-[#C0E1C6]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  expired ? "bg-slate-400" : "bg-[#5AA86A]"
                }`}
              />
              지원금 · 혜택
            </span>
            {!expired && <DeadlineBadge daysLeft={daysLeft} />}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 tabular-nums">
            <CalendarIcon className="h-3 w-3" />
            {formatPeriod(item.startDate, item.endDate)}
          </span>
        </div>

        {/* 제목 + 만료 시 우측 붉은 안내 */}
        <div className="mt-2 flex items-center justify-between gap-2">
          <h3
            className={`min-w-0 truncate text-base font-bold tracking-tight sm:text-[17px] ${
              expired ? "text-slate-700" : "text-slate-900"
            }`}
          >
            {item.name}
          </h3>
          {expired && (
            <span className="shrink-0 text-[11px] font-bold text-red-600">
              최신 내용 확인 요망
            </span>
          )}
        </div>

        {/* 대상자 강조 배지 */}
        <div
          className={`mt-2 flex items-center gap-2 rounded-xl px-3 py-2 ring-1 ring-inset ${
            expired
              ? "bg-slate-200/70 ring-slate-300"
              : "bg-[#E5F4E7] ring-[#C3E2C8]"
          }`}
        >
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-white ${
              expired ? "bg-slate-500" : "bg-[#4E965E]"
            }`}
          >
            대상
          </span>
          <span
            className={`truncate text-sm font-bold ${
              expired ? "text-slate-700" : "text-[#1F4F2B]"
            }`}
          >
            {item.target}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-700">
          {item.summary}
        </p>
      </div>

      <div
        className={`flex items-center justify-between gap-2 border-t pt-2.5 text-[11px] ${
          expired ? "border-slate-300/80" : "border-[#D7EBD9]"
        }`}
      >
        <span className="inline-flex min-w-0 items-center gap-1 text-slate-600">
          <PinIcon
            className={`h-3.5 w-3.5 shrink-0 ${
              expired ? "text-slate-500" : "text-[#4E965E]"
            }`}
          />
          <span className="truncate">{item.location}</span>
        </span>
        <CardActionLink
          link={item.link}
          colorClass={expired ? "text-slate-600" : "text-[#286336]"}
        />
      </div>
    </article>
  );
}

// 행사/축제 카드 (담백한 하늘색 계열 통일, 만료 시 회색 + 우측 붉은 안내)
function EventCard({
  item,
  daysLeft,
  expired,
}: {
  item: LocalInfoItem;
  daysLeft: number | null;
  expired: boolean;
}) {
  const dateInfo = parseEventDate(item.startDate, item.endDate);

  return (
    <article
      className={`flex h-full overflow-hidden rounded-2xl border shadow-[0_4px_14px_-6px_rgba(30,55,75,0.10)] transition-all duration-200 hover:-translate-y-0.5 ${
        expired
          ? "border-slate-300 bg-[#F1F3F5]"
          : "border-[#B8D7ED] bg-[#F0F7FC] hover:border-[#85BBE0] hover:shadow-[0_10px_24px_-10px_rgba(45,118,168,0.22)]"
      }`}
    >
      {/* 왼쪽 날짜 박스 */}
      <div
        className={`flex w-20 shrink-0 flex-col items-center justify-center px-2 py-3 text-center sm:w-[88px] ${
          expired
            ? "border-r border-slate-300/80 bg-[#E4E7EB]"
            : "border-r border-[#D0E6F5] bg-[#E2F1FB]"
        }`}
      >
        <span
          className={`text-xs font-bold ${
            expired ? "text-slate-600" : "text-[#1E608D]"
          }`}
        >
          {dateInfo.month}
        </span>
        <span
          className={`mt-0.5 text-3xl leading-none font-extrabold tracking-tight tabular-nums sm:text-[34px] ${
            expired ? "text-slate-700" : "text-[#134263]"
          }`}
        >
          {dateInfo.day}
        </span>
        <span
          className={`mt-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold ring-1 tabular-nums ${
            expired
              ? "text-slate-600 ring-slate-300"
              : "text-[#1E608D] ring-[#C3DFEE]"
          }`}
        >
          {dateInfo.sub}
        </span>
      </div>

      {/* 오른쪽 정보 영역 */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                  expired
                    ? "bg-slate-200/80 text-slate-600 ring-slate-300"
                    : "bg-[#DFEFFA] text-[#1D5F8A] ring-[#C1DFEF]"
                }`}
              >
                행사 · 축제
              </span>
              {!expired && <DeadlineBadge daysLeft={daysLeft} />}
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
              {item.target}
            </span>
          </div>

          {/* 제목 + 만료 시 우측 붉은 안내 */}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <h3
              className={`min-w-0 truncate text-base font-bold tracking-tight sm:text-[17px] ${
                expired ? "text-slate-700" : "text-slate-900"
              }`}
            >
              {item.name}
            </h3>
            {expired && (
              <span className="shrink-0 text-[11px] font-bold text-red-600">
                최신 내용 확인 요망
              </span>
            )}
          </div>

          <p className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs font-medium text-slate-700">
            <PinIcon
              className={`h-3.5 w-3.5 shrink-0 ${
                expired ? "text-slate-500" : "text-[#3A84B5]"
              }`}
            />
            <span className="truncate">{item.location}</span>
          </p>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
            {item.summary}
          </p>
        </div>

        <div
          className={`flex items-center justify-between gap-2 border-t pt-2 text-[11px] ${
            expired ? "border-slate-300/80" : "border-[#D5E8F5]"
          }`}
        >
          <span className="truncate text-slate-600 tabular-nums">
            {formatPeriod(item.startDate, item.endDate)}
          </span>
          <CardActionLink
            link={item.link}
            colorClass={expired ? "text-slate-600" : "text-[#1E608D]"}
          />
        </div>
      </div>
    </article>
  );
}

const REGIONS: RegionFilter[] = ["전체", "성남", "경기", "전국"];

export default function HomeInfoBoard({
  benefits,
  events,
  today,
}: {
  benefits: LocalInfoItem[];
  events: LocalInfoItem[];
  today: string;
}) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<RegionFilter>("전체");
  const [activeOnly, setActiveOnly] = useState(false);
  const [showExpiredBenefits, setShowExpiredBenefits] = useState(false);
  const [showExpiredEvents, setShowExpiredEvents] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();

  const filterList = (list: LocalInfoItem[]) =>
    list.filter((item) => {
      if (!matchesRegion(item, region)) return false;
      const daysLeft = getDaysRemaining(item, today);
      const expired = daysLeft !== null && daysLeft < 0;
      if (activeOnly && expired) return false;
      if (!normalizedQuery) return true;
      const haystack =
        `${item.name} ${item.location} ${item.target} ${item.summary}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });

  const filteredBenefits = useMemo(
    () => filterList(benefits),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [benefits, region, activeOnly, normalizedQuery, today],
  );
  const filteredEvents = useMemo(
    () => filterList(events),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, region, activeOnly, normalizedQuery, today],
  );

  const activeBenefits = filteredBenefits.filter((item) => {
    const d = getDaysRemaining(item, today);
    return d === null || d >= 0;
  });
  const expiredBenefits = filteredBenefits.filter((item) => {
    const d = getDaysRemaining(item, today);
    return d !== null && d < 0;
  });

  const activeEvents = filteredEvents.filter((item) => {
    const d = getDaysRemaining(item, today);
    return d === null || d >= 0;
  });
  const expiredEvents = filteredEvents.filter((item) => {
    const d = getDaysRemaining(item, today);
    return d !== null && d < 0;
  });

  const hasFilters =
    normalizedQuery.length > 0 || region !== "전체" || activeOnly;

  return (
    <div className="space-y-6">
      {/* 검색창 + 지역/상태 필터 바 */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_2px_10px_-4px_rgba(15,41,74,0.06)] sm:flex-row sm:items-center sm:justify-between">
        {/* 검색창 */}
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="지원금, 행사명, 대상, 장소 검색..."
            aria-label="지원금 및 행사 검색"
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-8 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#78B987] focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="검색어 지우기"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full px-1.5 py-0.5 text-xs font-bold text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              ×
            </button>
          )}
        </div>

        {/* 지역 필터 + 유효한 정보만 보기 */}
        <div className="flex flex-wrap items-center gap-1.5">
          {REGIONS.map((itemRegion) => (
            <button
              key={itemRegion}
              type="button"
              onClick={() => setRegion(itemRegion)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                region === itemRegion
                  ? "bg-[#3C8350] text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {itemRegion}
            </button>
          ))}
          <span
            className="mx-0.5 hidden h-4 w-px bg-slate-200 sm:inline-block"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => setActiveOnly((prev) => !prev)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeOnly
                ? "bg-[#1E608D] text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {activeOnly ? "✓ 유효 정보만" : "유효 정보만"}
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setRegion("전체");
                setActiveOnly(false);
              }}
              className="px-2 py-1 text-[11px] font-medium text-slate-500 underline underline-offset-2 hover:text-slate-800"
            >
              초기화
            </button>
          )}
        </div>
      </div>

      {/* 지원금/혜택 정보 섹션 */}
      <section
        id="benefits"
        aria-labelledby="benefits-heading"
        className="scroll-mt-14"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#5AA86A]" />
            <h2
              id="benefits-heading"
              className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg"
            >
              지원금/혜택 정보
            </h2>
          </div>
          <span className="rounded-full bg-[#E5F4E7] px-2.5 py-0.5 text-xs font-semibold text-[#286336] ring-1 ring-inset ring-[#C0E1C6] tabular-nums">
            유효 {activeBenefits.length}건
            {!activeOnly && expiredBenefits.length > 0
              ? ` · 지난 ${expiredBenefits.length}건`
              : ""}
          </span>
        </div>

        {activeBenefits.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {activeBenefits.map((item) => (
              <BenefitCard
                key={String(item.id)}
                item={item}
                daysLeft={getDaysRemaining(item, today)}
                expired={false}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-5 py-6 text-center text-sm text-slate-500">
            조건에 맞는 현재 유효한 지원금/혜택 정보가 없습니다.
          </div>
        )}

        {/* 지난 지원금/혜택 접어두기 / 펼쳐보기 */}
        {!activeOnly && expiredBenefits.length > 0 && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowExpiredBenefits((prev) => !prev)}
              aria-expanded={showExpiredBenefits}
              className="flex w-full items-center justify-between rounded-xl border border-slate-300/90 bg-[#EEF1F4] px-4 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#E4E8ED]"
            >
              <span>
                지난 지원금/혜택 {expiredBenefits.length}건{" "}
                {showExpiredBenefits ? "접기" : "펼쳐보기"}
              </span>
              <span aria-hidden="true">{showExpiredBenefits ? "▴" : "▾"}</span>
            </button>

            {showExpiredBenefits && (
              <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {expiredBenefits.map((item) => (
                  <BenefitCard
                    key={String(item.id)}
                    item={item}
                    daysLeft={getDaysRemaining(item, today)}
                    expired
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 이번 달 행사/축제 섹션 */}
      <section
        id="events"
        aria-labelledby="events-heading"
        className="scroll-mt-14"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#3A84B5]" />
            <h2
              id="events-heading"
              className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg"
            >
              이번 달 행사/축제
            </h2>
          </div>
          <span className="rounded-full bg-[#E2F1FB] px-2.5 py-0.5 text-xs font-semibold text-[#1E608D] ring-1 ring-inset ring-[#C1DFEF] tabular-nums">
            유효 {activeEvents.length}건
            {!activeOnly && expiredEvents.length > 0
              ? ` · 지난 ${expiredEvents.length}건`
              : ""}
          </span>
        </div>

        {activeEvents.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {activeEvents.map((item) => (
              <EventCard
                key={String(item.id)}
                item={item}
                daysLeft={getDaysRemaining(item, today)}
                expired={false}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-5 py-5 text-center text-sm text-slate-500">
            현재 진행 중인 행사/축제가 없습니다.
          </div>
        )}

        {/* 지난 행사/축제 접어두기 / 펼쳐보기 */}
        {!activeOnly && expiredEvents.length > 0 && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowExpiredEvents((prev) => !prev)}
              aria-expanded={showExpiredEvents}
              className="flex w-full items-center justify-between rounded-xl border border-slate-300/90 bg-[#EEF1F4] px-4 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#E4E8ED]"
            >
              <span>
                지난 행사/축제 {expiredEvents.length}건{" "}
                {showExpiredEvents ? "접기" : "펼쳐보기"}
              </span>
              <span aria-hidden="true">{showExpiredEvents ? "▴" : "▾"}</span>
            </button>

            {showExpiredEvents && (
              <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {expiredEvents.map((item) => (
                  <EventCard
                    key={String(item.id)}
                    item={item}
                    daysLeft={getDaysRemaining(item, today)}
                    expired
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
