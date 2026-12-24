import fs from "node:fs";
import path from "node:path";

// 각 행사·혜택 항목의 정보 모양(타입) 정의
export type LocalInfoItem = {
  id: string;
  name: string;
  category: "행사" | "혜택";
  startDate: string;
  endDate: string;
  location: string;
  target: string;
  summary: string;
  description?: string;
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
  return data.items.find((item) => item.id === id);
}

// 날짜 보기 좋게 바꾸기 (예: 2026-04-05 → 2026.04.05)
export function formatPeriod(startDate: string, endDate: string): string {
  const start = startDate.replaceAll("-", ".");
  const end = endDate.replaceAll("-", ".");
  return start === end ? start : `${start} ~ ${end}`;
}
