import fs from "node:fs";
import path from "node:path";

// 공식 상세 조회 결과(인사이트 팝업에 로그인 없이 그대로 표시할 상세 내용)
export type LocalInfoDetail = {
  target?: string;
  benefits?: string;
  howToApply?: string;
  documents?: string;
  contacts?: string;
  criteria?: string;
  officialUpdatedAt?: string;
};

// 각 행사·혜택 항목의 정보 모양(타입) 정의
export type LocalInfoItem = {
  id: string | number;
  name: string;
  category: "행사" | "교육" | "혜택";
  startDate: string;
  endDate: string;
  location: string;
  contact?: string;
  target: string;
  note?: string;
  regionTag?: "성남시민" | "경기도민" | "서울시민" | "전국민";
  ageGroups?: Array<"70세이상" | "65세이상" | "60세이상" | "59세이하">;
  featured?: boolean;
  summary: string;
  description?: string;
  detail?: LocalInfoDetail;
  link: string;
};

// local-info.json 파일 전체 모양 정의
export type LocalInfoData = {
  region: string;
  source: string;
  lastUpdated: string;
  items: LocalInfoItem[];
};

// public/data/local-info.json 파일을 읽어오는 함수 (빌드할 때 실행됨)
export function getLocalInfoData(): LocalInfoData {
  const filePath = path.join(
    process.cwd(),
    "public",
    "data",
    "local-info.json",
  );
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as LocalInfoData;
}

// id로 특정 행사·혜택 항목 하나만 찾아오는 함수
export function getLocalInfoItemById(id: string): LocalInfoItem | undefined {
  const data = getLocalInfoData();
  return data.items.find((item) => String(item.id) === id);
}

// 날짜 보기 좋게 바꾸기 (예: 2026-04-05 → 2026.04.05)
export function formatPeriod(startDate: string, endDate: string): string {
  const start = startDate.replaceAll("-", ".");
  const end = endDate.replaceAll("-", ".");
  return start === end ? start : `${start} ~ ${end}`;
}

// 한국 시간(KST) 기준 오늘 날짜 (YYYY-MM-DD)
export function getTodayKST(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

// 데이터 시각과 빌드(배포) 시각 중 더 최신 시각을 ISO 문자열(KST)로 반환
export function getLatestUpdatedIso(dataLastUpdated: string): string {
  const now = new Date();
  const dataDate = new Date(dataLastUpdated);
  const chosen =
    !Number.isNaN(dataDate.getTime()) && dataDate.getTime() > now.getTime()
      ? dataDate
      : now;
  const kst = new Date(chosen.getTime() + 9 * 60 * 60 * 1000);
  return `${kst.toISOString().slice(0, 19)}+09:00`;
}

// 업데이트 날짜를 "년.월.일(요일)오전??시" 형식으로 변환
export function formatUpdatedAt(raw: string): string {
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

  const dateOnlyMatch = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    const utcDate = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    const dayName = weekdays[utcDate.getUTCDay()];
    // 날짜만 저장된 경우 매일 자동 실행 시간인 오전7시 기준 표시
    return `${y}.${m}.${d}(${dayName})오전7시`;
  }

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const kst = new Date(parsed.getTime() + 9 * 60 * 60 * 1000);
    const y = kst.getUTCFullYear();
    const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
    const d = String(kst.getUTCDate()).padStart(2, "0");
    const dayName = weekdays[kst.getUTCDay()];
    const hour24 = kst.getUTCHours();
    const ampm = hour24 < 12 ? "오전" : "오후";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${y}.${m}.${d}(${dayName})${ampm}${hour12}시`;
  }

  return raw.replaceAll("-", ".");
}

// 종료일 기준 남은 일수 계산 ("상시"이거나 날짜 형식이 아니면 null)
export function getDaysRemaining(
  item: LocalInfoItem,
  today: string,
): number | null {
  const end = item.endDate.trim();
  if (!end || end === "상시" || !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
    return null;
  }
  const endTime = Date.parse(`${end}T00:00:00Z`);
  const todayTime = Date.parse(`${today}T00:00:00Z`);
  return Math.round((endTime - todayTime) / (1000 * 60 * 60 * 24));
}

// 종료일 기준 유효기간 만료 여부 판별 ("상시"는 항상 유효)
export function isItemExpired(item: LocalInfoItem, today: string): boolean {
  const days = getDaysRemaining(item, today);
  return days !== null && days < 0;
}

// 유효한 정보 먼저(마감임박 → 상시), 같은 마감일이면 게시일이 빠른 순으로 정렬
export function sortLocalInfoItems(
  items: LocalInfoItem[],
  today: string,
): LocalInfoItem[] {
  return [...items].sort((a, b) => {
    const aExpired = isItemExpired(a, today);
    const bExpired = isItemExpired(b, today);
    if (aExpired !== bExpired) {
      return aExpired ? 1 : -1;
    }

    const aEndSort = a.endDate === "상시" || !a.endDate ? "9999-12-31" : a.endDate;
    const bEndSort = b.endDate === "상시" || !b.endDate ? "9999-12-31" : b.endDate;
    const endDiff = aEndSort.localeCompare(bEndSort);
    if (endDiff !== 0) {
      return endDiff;
    }

    return a.startDate.localeCompare(b.startDate);
  });
}
