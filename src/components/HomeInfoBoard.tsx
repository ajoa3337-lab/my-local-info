"use client";

import { useEffect, useMemo, useState } from "react";
import FeedbackBox from "@/components/FeedbackBox";
import { ANNUAL_SEONGNAM_EDUCATION } from "@/data/annual-education";
import type { LocalInfoItem } from "@/lib/local-info";

type RegionFilter = "전국민" | "경기도민" | "성남시민" | "서울시민" | null;
type AgeFilter = "70세이상" | "65세이상" | "60세이상" | "59세이하" | null;
type ActiveTab = "benefits" | "events";
type EduSubFilter = "all" | "education" | "festival";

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

// 시작일까지 남은 일수 계산 (접수 예정 여부 판별)
function getDaysUntilStart(item: LocalInfoItem, today: string): number | null {
  const start = item.startDate.trim();
  if (!start || !/^\d{4}-\d{2}-\d{2}$/.test(start)) {
    return null;
  }
  const startTime = Date.parse(`${start}T00:00:00Z`);
  const todayTime = Date.parse(`${today}T00:00:00Z`);
  return Math.round((startTime - todayTime) / (1000 * 60 * 60 * 24));
}

// 신청 상태 배지 계산 (접수 예정 / 마감임박 / 접수 중 / 상시 접수)
function getStatusBadge(
  item: LocalInfoItem,
  today: string,
  daysLeft: number | null,
  expired: boolean,
): { label: string; className: string } | null {
  if (expired) {
    return {
      label: "최신 내용 확인 요망",
      className: "font-bold text-red-600",
    };
  }
  const daysUntilStart = getDaysUntilStart(item, today);
  if (daysUntilStart !== null && daysUntilStart > 0) {
    return {
      label: `접수 예정 (D-${daysUntilStart})`,
      className:
        "rounded-full bg-[#EFEAFE] px-2 py-0.5 text-[10.5px] font-bold text-[#53389E] ring-1 ring-inset ring-[#D8CDF9]",
    };
  }
  if (daysLeft !== null && daysLeft >= 0 && daysLeft <= 4) {
    return {
      label: daysLeft === 0 ? "오늘 마감" : `D-${daysLeft} 마감임박`,
      className:
        "rounded-full bg-[#FFF2E2] px-2 py-0.5 text-[10.5px] font-bold text-[#B85414] ring-1 ring-inset ring-[#F3CFA6]",
    };
  }
  if (item.endDate.trim() === "상시") {
    return {
      label: "상시 접수",
      className:
        item.category === "혜택"
          ? "rounded-full bg-[#E3F3E6] px-2 py-0.5 text-[10.5px] font-bold text-[#276335] ring-1 ring-inset ring-[#C0E1C6]"
          : "rounded-full bg-[#E2F0FB] px-2 py-0.5 text-[10.5px] font-bold text-[#1C5B87] ring-1 ring-inset ring-[#B8D7ED]",
    };
  }
  return {
    label: "접수 중",
    className:
      "rounded-full bg-[#E3F3E6] px-2 py-0.5 text-[10.5px] font-bold text-[#276335] ring-1 ring-inset ring-[#C0E1C6]",
  };
}

function isExternalUrl(link: string): boolean {
  const trimmed = link.trim();
  return trimmed.startsWith("http://") || trimmed.startsWith("https://");
}

// 지역 그룹 필터 매칭 (regionTag가 있으면 우선 사용)
function matchesRegion(item: LocalInfoItem, region: RegionFilter): boolean {
  if (!region) return true;
  if (item.regionTag) {
    if (region === "성남시민") return item.regionTag === "성남시민";
    if (region === "경기도민") {
      return item.regionTag === "경기도민" || item.regionTag === "성남시민";
    }
    if (region === "서울시민") return item.regionTag === "서울시민";
    return item.regionTag === "전국민";
  }
  const text = `${item.name} ${item.location} ${item.target} ${item.summary}`;
  if (region === "성남시민") {
    return text.includes("성남") || text.includes("판교");
  }
  if (region === "경기도민") {
    return (
      text.includes("경기") ||
      text.includes("성남") ||
      text.includes("판교")
    );
  }
  if (region === "서울시민") {
    return text.includes("서울");
  }
  return (
    !text.includes("성남") &&
    !text.includes("판교") &&
    !text.includes("경기") &&
    !text.includes("서울")
  );
}

// 연령 그룹 필터 매칭 (ageGroups가 있으면 정확히 매칭)
function matchesAge(item: LocalInfoItem, age: AgeFilter): boolean {
  if (!age) return true;
  if (Array.isArray(item.ageGroups) && item.ageGroups.length > 0) {
    return item.ageGroups.includes(age);
  }
  const text = `${item.name} ${item.target} ${item.summary}`;
  const isYouthOnly = /만\s*19~34세|청년|어린이|출산|신생아|임산부/.test(text);
  const isSeniorOnly =
    /65세\s*이상|70세\s*이상|기초연금|노인장기요양|어르신|노인\s/.test(text);

  if (age === "70세이상" || age === "65세이상" || age === "60세이상") {
    return !isYouthOnly;
  }
  return !isSeniorOnly;
}

// 정렬: 유효한 정보 먼저 → 마감일 가까운 순(상시는 뒤쪽) → 같은 마감일이면 게시일 빠른 순
function sortByDeadlineAndPosted(
  list: LocalInfoItem[],
  today: string,
): LocalInfoItem[] {
  return [...list].sort((a, b) => {
    const aDays = getDaysRemaining(a, today);
    const bDays = getDaysRemaining(b, today);
    const aExpired = aDays !== null && aDays < 0;
    const bExpired = bDays !== null && bDays < 0;
    if (aExpired !== bExpired) return aExpired ? 1 : -1;

    const aEndSort = a.endDate === "상시" || !a.endDate ? "9999-12-31" : a.endDate;
    const bEndSort = b.endDate === "상시" || !b.endDate ? "9999-12-31" : b.endDate;
    const endDiff = aEndSort.localeCompare(bEndSort);
    if (endDiff !== 0) return endDiff;

    return a.startDate.localeCompare(b.startDate);
  });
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

// 연락처 텍스트 렌더링 (실제 버튼은 우측 "신청·안내 ↗"로 분리해 직관성 강화)
function ContactReference({ item }: { item: LocalInfoItem }) {
  const hasContact = Boolean(item.contact && item.contact.trim().length > 0);
  if (hasContact) {
    return <span className="font-medium text-slate-700">{item.contact!.trim()}</span>;
  }
  return <span className="font-medium text-slate-500">공식 공지 참조</span>;
}

// 카드별 공유/복사 버튼 (모바일 공유창 우선, PC 클립보드 복사)
function ShareButton({ item }: { item: LocalInfoItem }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = isExternalUrl(item.link)
      ? item.link
      : `${window.location.origin}/`;
    const shareText = `[ajoa 소식통] ${item.name} — ${item.summary} (${formatPeriod(item.startDate, item.endDate)})`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: item.name,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // 공유창을 닫았거나 미지원 시 복사 폴백
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // 클립보드 권한 차단 시 무시
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      aria-label={`${item.name} 공유하기`}
      className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
    >
      {copied ? "복사됨 ✓" : "공유"}
    </button>
  );
}

// 인사이트 상세보기 모달 (외부 로그인·목록 이동 없이 여기서 먼저 모든 공식 내용을 확인)
function InfoDetailModal({
  item,
  today,
  onClose,
}: {
  item: LocalInfoItem;
  today: string;
  onClose: () => void;
}) {
  const isBenefit = item.category === "혜택";
  const daysLeft = getDaysRemaining(item, today);
  const expired = daysLeft !== null && daysLeft < 0;
  const statusBadge = getStatusBadge(item, today, daysLeft, expired);
  const isSeoulOnly =
    item.regionTag === "서울시민" ||
    /서울특별시민만|서울시민만/.test(
      `${item.location} ${item.target} ${item.note ?? ""}`,
    );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const d = item.detail;
  const sections: Array<{ label: string; body: string }> = [
    { label: "지원 대상", body: d?.target || item.target },
    { label: "지원 내용", body: d?.benefits || item.summary },
    { label: "신청 방법", body: d?.howToApply || "" },
    { label: "구비 서류", body: d?.documents || "" },
    { label: "선정 기준 · 주의사항", body: d?.criteria || item.note || "" },
    {
      label: "문의 · 연락처",
      body: d?.contacts || item.contact || "공식 안내 페이지 참조",
    },
  ].filter((sec) => sec.body.trim().length > 0);

  const headerBg = expired
    ? "bg-[#EEF1F4] border-slate-200"
    : isBenefit
      ? "bg-[#EAF5EC] border-[#B8DBBD]"
      : "bg-[#E6F2FA] border-[#B8D7ED]";

  const primaryBtn = expired
    ? "bg-slate-700 hover:bg-slate-800"
    : isBenefit
      ? "bg-[#2F6A3B] hover:bg-[#24542E]"
      : "bg-[#1E608D] hover:bg-[#174E73]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl"
      >
        {/* 모달 상단 */}
        <div className={`border-b px-5 py-4 ${headerBg}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                    isBenefit
                      ? "bg-white text-[#286336] ring-1 ring-inset ring-[#B8DBBD]"
                      : "bg-white text-[#1E608D] ring-1 ring-inset ring-[#B8D7ED]"
                  }`}
                >
                  {isBenefit
                    ? "지원금·혜택"
                    : item.category === "교육"
                      ? "교육·모집"
                      : "행사·축제"}
                </span>
                {statusBadge && (
                  <span className={statusBadge.className}>
                    {statusBadge.label}
                  </span>
                )}
                {isSeoulOnly && (
                  <span className="rounded-full bg-[#FFF4DC] px-2 py-0.5 text-[10.5px] font-bold text-[#9A5B00] ring-1 ring-inset ring-[#F1D294]">
                    서울특별시민만 대상
                  </span>
                )}
              </div>
              <h2
                id="detail-modal-title"
                className="mt-2 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl"
              >
                {item.name}
              </h2>
              <p className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
                {item.location} · 기간: {formatPeriod(item.startDate, item.endDate)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="상세 창 닫기"
              className="shrink-0 rounded-full bg-white/80 px-2.5 py-1 text-sm font-bold text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
            >
              ×
            </button>
          </div>
        </div>

        {/* 모달 본문 */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-slate-800">
          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
            <p>
              로그인 없이 <strong>ajoa 소식통</strong> 안에서 공개된 공식 핵심
              정보를 먼저 확인하실 수 있습니다.
            </p>
            <p className="mt-1 font-medium text-[#1E608D]">
              {isBenefit
                ? "※ 상세 조회는 로그인 없이 가능하며, 실제 온라인 신청 시 정부24 로그인이 필요합니다."
                : "※ 공고 확인은 로그인 없이 가능하며, 실제 신청하기를 누르시면 해당 사이트에서 로그인이 필요합니다."}
            </p>
          </div>

          {sections.map((sec) => (
            <div key={sec.label} className="space-y-1">
              <h3 className="text-xs font-extrabold tracking-tight text-slate-500">
                {sec.label}
              </h3>
              <p className="whitespace-pre-line rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-[13.5px] leading-relaxed text-slate-800">
                {sec.body}
              </p>
            </div>
          ))}

          {d?.officialUpdatedAt && (
            <p className="text-right text-[11px] text-slate-400 tabular-nums">
              공식 데이터 기준일: {d.officialUpdatedAt.replaceAll("-", ".")}
            </p>
          )}
        </div>

        {/* 모달 하단 버튼 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#F8FAFC] px-5 py-3">
          <div className="flex items-center gap-2">
            <ShareButton item={item} />
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              닫기
            </button>
          </div>
          {isExternalUrl(item.link) && (
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center rounded-lg px-4 py-1.5 text-xs font-bold text-white transition-colors ${primaryBtn}`}
            >
              {isBenefit ? "정부24 공식 상세 보기 ↗" : "공식 신청 페이지 ↗"}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// 3줄 요약형 카드 (지원금·혜택: 연두 / 교육·신청: 하늘 / 만료: 회색 + 붉은 안내)
function CompactInfoCard({
  item,
  today,
  daysLeft,
  expired,
  onOpenDetail,
}: {
  item: LocalInfoItem;
  today: string;
  daysLeft: number | null;
  expired: boolean;
  onOpenDetail: (item: LocalInfoItem) => void;
}) {
  const isBenefit = item.category === "혜택";
  const statusBadge = getStatusBadge(item, today, daysLeft, expired);

  const cardTheme = expired
    ? "border-slate-300 bg-[#F1F3F5]"
    : isBenefit
      ? "border-[#B8DBBD] bg-[#F2F9F3] hover:border-[#8BC796] hover:shadow-[0_6px_18px_-8px_rgba(74,143,89,0.22)]"
      : "border-[#B8D7ED] bg-[#F0F7FC] hover:border-[#85BBE0] hover:shadow-[0_6px_18px_-8px_rgba(45,118,168,0.22)]";

  const actionBtnTheme = expired
    ? "bg-slate-600 text-white hover:bg-slate-700"
    : isBenefit
      ? "bg-[#2F6A3B] text-white hover:bg-[#24542E]"
      : "bg-[#1E608D] text-white hover:bg-[#174E73]";

  const orgLabel = isBenefit ? "주관" : "주관·장소";
  const isSeoulOnly =
    item.regionTag === "서울시민" ||
    /서울특별시민만|서울시민만/.test(
      `${item.location} ${item.target} ${item.note ?? ""}`,
    );
  const extraNote = item.note?.trim()
    ? `${item.target} · ${item.note.trim()}`
    : `${item.target} · 세부 제외·제한 사항은 공지 확인`;

  return (
    <article
      className={`rounded-xl border px-3.5 py-2 shadow-[0_1px_6px_-4px_rgba(25,45,60,0.08)] transition-all duration-150 ${cardTheme}`}
    >
      {/* 좌측 3줄 안내 / 우측 상태·기간 + 공유·신청 버튼 — 컴팩트하고 가독성 있는 2열 배치 */}
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {/* 좌측: 3줄 (제목+요약 / 주관+연락처 / 참조) */}
        <div className="min-w-0 flex-1 space-y-0.5 leading-snug">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:flex-nowrap">
            {!isBenefit && (
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-inset ${
                  item.category === "교육"
                    ? "bg-[#E2F0FB] text-[#1C5B87] ring-[#B8D7ED]"
                    : "bg-[#E3F5F0] text-[#1B6B5A] ring-[#B4E0D4]"
                }`}
              >
                {item.category === "교육" ? "교육·모집" : "행사·축제"}
              </span>
            )}
            <h3
              className={`shrink-0 text-[14.5px] font-bold tracking-tight ${
                expired ? "text-slate-700" : "text-slate-900"
              }`}
            >
              {item.name}
            </h3>
            {isSeoulOnly && (
              <span className="shrink-0 rounded-full bg-[#FFF4DC] px-1.5 py-0.5 text-[10px] font-bold text-[#9A5B00] ring-1 ring-inset ring-[#F1D294]">
                서울특별시민만 대상
              </span>
            )}
            <span className="line-clamp-2 text-[12.5px] text-slate-600 sm:line-clamp-none sm:truncate">
              {item.summary}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-slate-700">
            <span>
              <strong className="font-semibold text-slate-800">{orgLabel}:</strong>{" "}
              {item.location}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <span>
              <strong className="font-semibold text-slate-800">연락처:</strong>{" "}
              <ContactReference item={item} />
            </span>
          </div>

          <p className="line-clamp-1 text-[11px] text-slate-500">
            <span className="font-semibold text-slate-600">참조:</span>{" "}
            {extraNote}
          </p>
        </div>

        {/* 우측: 2줄 (상태+날짜 / 공유+신청·안내) */}
        <div className="flex shrink-0 flex-row items-center justify-between gap-2 sm:flex-col sm:items-end sm:justify-center sm:gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
            {statusBadge && (
              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                title="상세 안내 보기"
                className={`cursor-pointer transition-opacity hover:opacity-80 ${statusBadge.className}`}
              >
                {statusBadge.label}
              </button>
            )}
            <span
              className={`font-medium ${
                expired ? "text-slate-500" : "text-slate-700"
              }`}
            >
              {formatPeriod(item.startDate, item.endDate)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <ShareButton item={item} />
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${actionBtnTheme}`}
            >
              신청·안내
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

const REGION_OPTIONS: Exclude<RegionFilter, null>[] = [
  "전국민",
  "경기도민",
  "성남시민",
  "서울시민",
];
const AGE_OPTIONS: Exclude<AgeFilter, null>[] = [
  "70세이상",
  "65세이상",
  "60세이상",
  "59세이하",
];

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
  const [region, setRegion] = useState<RegionFilter>(null);
  const [validOnly, setValidOnly] = useState(false);
  const [age, setAge] = useState<AgeFilter>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("benefits");
  const [eduSubFilter, setEduSubFilter] = useState<EduSubFilter>("all");
  const [showExpiredBenefits, setShowExpiredBenefits] = useState(false);
  const [showExpiredEvents, setShowExpiredEvents] = useState(false);
  const [showAnnualCalendar, setShowAnnualCalendar] = useState(false);
  const [selectedItem, setSelectedItem] = useState<LocalInfoItem | null>(null);

  // 이달의 핵심 3선 (featured: true 우선, 최대 3건)
  const featuredItems = useMemo(() => {
    const validAll = [...benefits, ...events].filter((item) => {
      const d = getDaysRemaining(item, today);
      return d === null || d >= 0;
    });
    const flagged = validAll.filter((item) => item.featured);
    return (flagged.length >= 3 ? flagged : [...flagged, ...validAll.filter((i) => !i.featured)]).slice(0, 3);
  }, [benefits, events, today]);

  // 상단 타이틀 배지(#benefits / #events) 클릭 및 타 페이지 이동 시 탭 즉시 전환
  useEffect(() => {
    const syncTabFromHash = () => {
      if (window.location.hash === "#events") {
        setActiveTab("events");
      } else if (window.location.hash === "#benefits") {
        setActiveTab("benefits");
      }
    };

    const timer = window.setTimeout(syncTabFromHash, 0);
    window.addEventListener("hashchange", syncTabFromHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", syncTabFromHash);
    };
  }, []);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.history.replaceState(null, "", tab === "events" ? "#events" : "#benefits");
  };

  const featuredIds = useMemo(
    () => new Set(featuredItems.map((item) => String(item.id))),
    [featuredItems],
  );

  const normalizedQuery = query.trim().toLowerCase();
  const hasFilters =
    normalizedQuery.length > 0 || region !== null || validOnly || age !== null;

  const applyFilters = (list: LocalInfoItem[]) => {
    const matched = list.filter((item) => {
      // 필터가 없는 기본 화면에서는 상단 "오늘 핵심추천 3선" 중복 표시 제거
      if (!hasFilters && featuredIds.has(String(item.id))) return false;
      if (!matchesRegion(item, region)) return false;
      if (!matchesAge(item, age)) return false;
      const daysLeft = getDaysRemaining(item, today);
      const expired = daysLeft !== null && daysLeft < 0;
      if (validOnly && expired) return false;
      if (!normalizedQuery) return true;
      const haystack =
        `${item.name} ${item.location} ${item.target} ${item.summary} ${item.note ?? ""}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
    return sortByDeadlineAndPosted(matched, today);
  };

  const filteredBenefits = useMemo(
    () => applyFilters(benefits),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [benefits, region, validOnly, age, normalizedQuery, today, featuredIds, hasFilters],
  );
  const filteredEvents = useMemo(
    () => applyFilters(events),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, region, validOnly, age, normalizedQuery, today, featuredIds, hasFilters],
  );

  const activeBenefits = filteredBenefits.filter((item) => {
    const d = getDaysRemaining(item, today);
    return d === null || d >= 0;
  });
  const expiredBenefits = filteredBenefits.filter((item) => {
    const d = getDaysRemaining(item, today);
    return d !== null && d < 0;
  });

  const activeEventsAll = filteredEvents.filter((item) => {
    const d = getDaysRemaining(item, today);
    return d === null || d >= 0;
  });
  const expiredEventsAll = filteredEvents.filter((item) => {
    const d = getDaysRemaining(item, today);
    return d !== null && d < 0;
  });

  const eduOnlyActiveCount = activeEventsAll.filter(
    (item) => item.category === "교육",
  ).length;
  const festivalOnlyActiveCount = activeEventsAll.filter(
    (item) => item.category === "행사",
  ).length;

  const matchesEduSub = (item: LocalInfoItem) => {
    if (eduSubFilter === "education") return item.category === "교육";
    if (eduSubFilter === "festival") return item.category === "행사";
    return true;
  };

  const activeEvents = activeEventsAll.filter(matchesEduSub);
  const expiredEvents = expiredEventsAll.filter(matchesEduSub);

  const isBenefitsTab = activeTab === "benefits";
  const currentActive = isBenefitsTab ? activeBenefits : activeEvents;
  const currentExpired = isBenefitsTab ? expiredBenefits : expiredEvents;
  const showCurrentExpired = isBenefitsTab
    ? showExpiredBenefits
    : showExpiredEvents;
  const toggleCurrentExpired = () => {
    if (isBenefitsTab) {
      setShowExpiredBenefits((prev) => !prev);
    } else {
      setShowExpiredEvents((prev) => !prev);
    }
  };

  return (
    <div className="space-y-3">
      {/* 검색창 + 2그룹 조회 범위 선택 (AND 조건) */}
      <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-[0_2px_10px_-4px_rgba(15,41,74,0.06)]">
        {/* 검색어 직접 입력 */}
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="지원금, 교육·강좌명, 기관, 대상 검색..."
            aria-label="지원금 및 교육·신청 검색"
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-9 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#78B987] focus:bg-white focus:outline-none"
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

        {/* 3개 그룹(검색 대상 / 연령 / 유효정보만·선택 초기화) 균형 분리 배치 */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* 그룹 1: 검색 대상 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 text-[11px] font-semibold text-slate-600">
              검색 대상 :
            </span>
            {REGION_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRegion((prev) => (prev === opt ? null : opt))}
                aria-pressed={region === opt}
                className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 transition-all ${
                  region === opt
                    ? "bg-[#3C8350] text-white shadow-xs ring-[#2F6A3B]"
                    : "bg-[#EEF6F0] text-[#286336] ring-[#ECC1D0] hover:bg-[#DFEFE2]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <span
            className="hidden h-4 w-px bg-slate-200 lg:inline-block"
            aria-hidden="true"
          />

          {/* 그룹 2: 연령 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 text-[11px] font-semibold text-slate-600">
              연령 :
            </span>
            {AGE_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAge((prev) => (prev === opt ? null : opt))}
                aria-pressed={age === opt}
                className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 transition-all ${
                  age === opt
                    ? "bg-[#1E608D] text-white shadow-xs ring-[#174E73]"
                    : "bg-[#EBF4FB] text-[#1E608D] ring-[#ECC1D0] hover:bg-[#DAEBF7]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <span
            className="hidden h-4 w-px bg-slate-200 lg:inline-block"
            aria-hidden="true"
          />

          {/* 그룹 3: 유효정보만 + 선택 초기화 (동일 연분홍 그라데이션 톤 통일) */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setValidOnly((prev) => !prev)}
              aria-pressed={validOnly}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition-all ${
                validOnly
                  ? "bg-gradient-to-r from-[#E46E97] via-[#DD5F8B] to-[#CE4D7B] text-white shadow-sm ring-1 ring-[#C64572]"
                  : "bg-gradient-to-r from-[#FDEBF1] via-[#FADCE6] to-[#F5CDDB] text-[#8E3556] ring-1 ring-[#ECC1D0] hover:from-[#FBDDE7] hover:to-[#F1BFCF]"
              }`}
            >
              {validOnly ? "✓ 유효정보만" : "유효정보만"}
            </button>

            <button
              type="button"
              onClick={() => {
                setQuery("");
                setRegion(null);
                setValidOnly(false);
                setAge(null);
              }}
              disabled={!hasFilters}
              className={`rounded-full bg-gradient-to-r from-[#FDEBF1] via-[#FADCE6] to-[#F5CDDB] px-3 py-1 text-xs font-bold text-[#8E3556] ring-1 ring-[#ECC1D0] transition-all ${
                hasFilters
                  ? "hover:from-[#FBDDE7] hover:to-[#F1BFCF]"
                  : "opacity-55"
              }`}
            >
              선택 초기화
            </button>
          </div>
        </div>
      </div>

      {/* 오늘 핵심추천 3선 (3줄 컴팩트 구성 + 우측 상단 "자세히" 버튼) */}
      {featuredItems.length > 0 && (
        <section
          aria-label="오늘 핵심추천 3선"
          className="rounded-2xl border border-[#DCE5EA] bg-white px-3.5 py-2.5 shadow-[0_2px_10px_-4px_rgba(15,41,74,0.05)]"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-1 rounded-full bg-[#E57399]" />
              <h2 className="text-xs font-extrabold tracking-tight text-slate-900 sm:text-sm">
                오늘 핵심추천 3선
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              추천 항목은 아래 목록에서 중복 제외됩니다
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {featuredItems.map((item) => {
              const isBenefit = item.category === "혜택";
              const badge = getStatusBadge(
                item,
                today,
                getDaysRemaining(item, today),
                false,
              );
              const detailBtnTheme = isBenefit
                ? "bg-[#2F6A3B] text-white"
                : "bg-[#1E608D] text-white";
              return (
                <button
                  key={`featured-${String(item.id)}`}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className={`flex cursor-pointer flex-col justify-start rounded-xl border px-3 py-2 text-left leading-snug transition-all hover:shadow-xs ${
                    isBenefit
                      ? "border-[#B8DBBD] bg-[#F2F9F3] hover:border-[#8BC796]"
                      : "border-[#B8D7ED] bg-[#F0F7FC] hover:border-[#85BBE0]"
                  }`}
                >
                  {/* 1줄: 구분·상태 (좌) / "자세히" 버튼 (우) */}
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1">
                      <span
                        className={`text-[10px] font-bold ${
                          isBenefit ? "text-[#2B6436]" : "text-[#1F5E8A]"
                        }`}
                      >
                        {isBenefit ? "지원금·혜택" : "교육·신청"}
                      </span>
                      {badge && (
                        <span className={badge.className}>{badge.label}</span>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${detailBtnTheme}`}
                    >
                      자세히
                    </span>
                  </div>
                  {/* 2줄: 제목 */}
                  <p className="mt-1 line-clamp-1 text-[13px] font-bold text-slate-900">
                    {item.name}
                  </p>
                  {/* 3줄: 핵심 한 줄 요약 */}
                  <p className="mt-0.5 line-clamp-1 text-[11.5px] text-slate-600">
                    {item.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 본문 헤더 한 줄 배치: 좌측 "지원금·혜택 [유효 ?건]" / 우측 "교육·신청 [유효 ?건]" (클릭 즉시 전환) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <button
          id="benefits"
          type="button"
          onClick={() => handleSelectTab("benefits")}
          aria-pressed={isBenefitsTab}
          className={`flex scroll-mt-4 items-center gap-2.5 rounded-xl px-3 py-1.5 transition-all ${
            isBenefitsTab
              ? "bg-[#EAF5EC] ring-1 ring-[#B8DBBD]"
              : "opacity-75 hover:bg-[#F2F9F3] hover:opacity-100"
          }`}
        >
          <span className="h-4 w-1 rounded-full bg-[#5AA86A]" />
          <span className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
            지원금·혜택
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#286336] ring-1 ring-inset ring-[#C0E1C6] tabular-nums">
            유효 {activeBenefits.length}건
          </span>
        </button>

        <button
          id="events"
          type="button"
          onClick={() => handleSelectTab("events")}
          aria-pressed={!isBenefitsTab}
          className={`flex scroll-mt-4 items-center gap-2.5 rounded-xl px-3 py-1.5 transition-all ${
            !isBenefitsTab
              ? "bg-[#E6F2FA] ring-1 ring-[#B8D7ED]"
              : "opacity-75 hover:bg-[#F0F7FC] hover:opacity-100"
          }`}
        >
          <span className="h-4 w-1 rounded-full bg-[#3A84B5]" />
          <span className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
            교육·신청
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#1E608D] ring-1 ring-inset ring-[#C1DFEF] tabular-nums">
            유효 {activeEventsAll.length}건
          </span>
        </button>
      </div>

      {/* 선택된 카테고리의 3줄 요약 카드 목록 (스크롤 최소화!) */}
      <section
        aria-label={isBenefitsTab ? "지원금·혜택 목록" : "교육·신청 목록"}
        className="space-y-2.5"
      >
        {/* 2단 소프트 탭: "교육·신청"을 눌렀을 때만 부드럽게 표시 */}
        {!isBenefitsTab && (
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="교육·신청 세부 분류"
          >
            {(
              [
                { key: "all", label: `전체 ${activeEventsAll.length}` },
                { key: "education", label: `교육·강좌 ${eduOnlyActiveCount}` },
                { key: "festival", label: `행사·축제 ${festivalOnlyActiveCount}` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setEduSubFilter(pill.key)}
                aria-pressed={eduSubFilter === pill.key}
                className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                  eduSubFilter === pill.key
                    ? "bg-[#1E608D] text-white shadow-xs"
                    : "border border-[#C9DFEE] bg-white text-[#235F8A] hover:bg-[#EDF5FB]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}

        {currentActive.length > 0 ? (
          <div className="space-y-1.5">
            {currentActive.map((item) => (
              <CompactInfoCard
                key={String(item.id)}
                item={item}
                today={today}
                daysLeft={getDaysRemaining(item, today)}
                expired={false}
                onOpenDetail={setSelectedItem}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-5 py-5 text-center text-sm text-slate-500">
            {isBenefitsTab
              ? "선택하신 조건에 맞는 유효한 지원금·혜택 정보가 없습니다."
              : eduSubFilter === "festival"
                ? "현재 등록된 진행 중 행사·축제 공고가 없습니다."
                : "선택하신 조건에 맞는 진행 중 교육·신청 공고가 없습니다."}
          </div>
        )}

        {/* 교육·신청 공식 바로가기 바 (항상 부드럽게 노출) */}
        {!isBenefitsTab && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DCE8F0] bg-[#F7FBFE] px-3.5 py-2.5 text-[11.5px]">
            <span className="font-semibold text-slate-600">
              성남시 공식 신청·공지:
            </span>
            <a
              href="https://www.seongnam.go.kr/apply"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#B8D7ED] bg-white px-2.5 py-1 font-semibold text-[#1E608D] transition-colors hover:bg-[#E8F3FB]"
            >
              통합예약 ↗
            </a>
            <a
              href="https://sugang.seongnam.go.kr"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#B8D7ED] bg-white px-2.5 py-1 font-semibold text-[#1E608D] transition-colors hover:bg-[#E8F3FB]"
            >
              통합 수강신청(도서관 등) ↗
            </a>
            <a
              href="https://learning.seongnam.go.kr"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#B8D7ED] bg-white px-2.5 py-1 font-semibold text-[#1E608D] transition-colors hover:bg-[#E8F3FB]"
            >
              배움숲(농업기술센터 등) ↗
            </a>
            <a
              href="https://www.snart.or.kr"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#B8D7ED] bg-white px-2.5 py-1 font-semibold text-[#1E608D] transition-colors hover:bg-[#E8F3FB]"
            >
              성남아트센터 ↗
            </a>
          </div>
        )}

        {/* 매년 이맘때 열리는 성남시 교육 예고 (접어두기/펼쳐보기) */}
        {!isBenefitsTab && (
          <div>
            <button
              type="button"
              onClick={() => setShowAnnualCalendar((prev) => !prev)}
              aria-expanded={showAnnualCalendar}
              className="flex w-full items-center justify-between rounded-xl border border-[#C9DFEE] bg-[#F2F8FC] px-4 py-2.5 text-left text-xs font-semibold text-[#1C557E] transition-colors hover:bg-[#E7F2FA]"
            >
              <span>
                매년 이맘때 열리는 성남시 교육 예고 (2026년 실적 기준)
              </span>
              <span aria-hidden="true">
                {showAnnualCalendar ? "접기 ▴" : "미리보기 ▾"}
              </span>
            </button>
            {showAnnualCalendar && (
              <div className="mt-2 space-y-2 rounded-xl border border-[#DCE8F0] bg-white p-4">
                <p className="text-[11.5px] text-slate-500">
                  공공데이터포털의 성남시 농업기술센터 연간 교육 기록 기준 참고
                  일정입니다. 실제 다음 모집 일정은 위 <strong>배움숲</strong>{" "}
                  또는 <strong>통합예약</strong>에서 최종 확인해 주세요.
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ANNUAL_SEONGNAM_EDUCATION.map((group) => (
                    <div
                      key={group.month}
                      className="rounded-lg border border-slate-100 bg-[#F8FBFD] px-3 py-2"
                    >
                      <p className="text-[11.5px] font-bold text-[#1E608D]">
                        {group.month}
                      </p>
                      <ul className="mt-1 space-y-0.5 text-[11.5px] text-slate-700">
                        {group.courses.map((course) => (
                          <li key={course}>· {course}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 지난 정보 접어두기 / 펼쳐보기 */}
        {!validOnly && currentExpired.length > 0 && (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={toggleCurrentExpired}
              aria-expanded={showCurrentExpired}
              className="flex w-full items-center justify-between rounded-xl border border-slate-300/90 bg-[#EEF1F4] px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#E4E8ED]"
            >
              <span>
                지난 {isBenefitsTab ? "지원금·혜택" : "교육·신청"}{" "}
                {currentExpired.length}건{" "}
                {showCurrentExpired ? "접기" : "펼쳐보기"}
              </span>
              <span aria-hidden="true">{showCurrentExpired ? "▴" : "▾"}</span>
            </button>
            {showCurrentExpired && (
              <div className="mt-2.5 space-y-2.5">
                {currentExpired.map((item) => (
                  <CompactInfoCard
                    key={String(item.id)}
                    item={item}
                    today={today}
                    daysLeft={getDaysRemaining(item, today)}
                    expired
                    onOpenDetail={setSelectedItem}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 개선의견(안) 접수창 */}
      <FeedbackBox />

      {/* 인사이트 상세보기 모달 */}
      {selectedItem && (
        <InfoDetailModal
          item={selectedItem}
          today={today}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
}
