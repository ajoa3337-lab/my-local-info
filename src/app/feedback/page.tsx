"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  GOOGLE_FORM_VIEW_URL,
  type FeedbackEntry,
} from "@/components/FeedbackBox";

// 연결된 Google 시트 읽기 전용 CSV 주소 (방문자는 보기만 가능, 수정/삭제 불가)
const GOOGLE_SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/1OcutujrBxyPpHj5BcOe5dmllzb29m9raQiwT6jAxhYg/gviz/tq?tqx=out:csv";

// 간단한 CSV 파서 (따옴표·쉼표·줄바꿈 안전 처리)
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function formatTimestampToDate(raw: string): string {
  const trimmed = raw.trim();
  const koMatch = trimmed.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  if (koMatch) {
    const [, y, m, d] = koMatch;
    return `${y}.${m.padStart(2, "0")}.${d.padStart(2, "0")}`;
  }
  const isoMatch = trimmed.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}.${m.padStart(2, "0")}.${d.padStart(2, "0")}`;
  }
  return trimmed || "-";
}

function normalizeStatus(raw: string): FeedbackEntry["status"] {
  const trimmed = raw.trim();
  if (trimmed === "반영") return "반영";
  if (trimmed === "미반영") return "미반영";
  return "대기";
}

function StatusBadge({ status }: { status: FeedbackEntry["status"] }) {
  const style =
    status === "반영"
      ? "bg-[#E2F2E5] text-[#286336] ring-[#C0E1C6]"
      : status === "미반영"
        ? "bg-slate-200 text-slate-600 ring-slate-300"
        : "bg-[#FFF2E2] text-[#B85414] ring-[#F3CFA6]";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${style}`}
    >
      {status}
    </span>
  );
}

async function fetchSheetEntries(): Promise<FeedbackEntry[]> {
  const response = await fetch(`${GOOGLE_SHEET_CSV_URL}&t=${Date.now()}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const csvText = await response.text();
  const rows = parseCsvRows(csvText);

  // 첫 줄은 헤더: "타임스탬프","분류","개선안 입력","반영 여부","반영일","반영 내용"
  const dataRows = rows.slice(1).filter((r) => (r[2] ?? "").trim().length > 0);
  return dataRows
    .map((r, idx) => ({
      id: `sheet-${idx}-${r[0] ?? ""}`,
      requestedAt: formatTimestampToDate(r[0] ?? ""),
      category: (r[1] ?? "").trim() || "기타",
      content: (r[2] ?? "").trim(),
      status: normalizeStatus(r[3] ?? ""),
      appliedAt: (r[4] ?? "").trim() || "-",
      note: (r[5] ?? "").trim() || "검토 대기 중",
    }))
    .reverse(); // 최신 접수 건이 위로 오도록 표시
}

export default function FeedbackStatusPage() {
  const [entries, setEntries] = useState<FeedbackEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<
    "전체" | FeedbackEntry["status"]
  >("전체");

  const loadSheetEntries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const parsed = await fetchSheetEntries();
      setEntries(parsed);
    } catch {
      setError(
        "접수 내역을 불러오지 못했습니다. 잠시 후 새로고침 버튼을 눌러 주세요.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchSheetEntries()
      .then((parsed) => {
        if (!active) return;
        setEntries(parsed);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(
          "접수 내역을 불러오지 못했습니다. 잠시 후 새로고침 버튼을 눌러 주세요.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleEntries =
    filterStatus === "전체"
      ? entries
      : entries.filter((entry) => entry.status === filterStatus);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7F8]">
      {/* 상단 담백한 연두 → 하늘 그라데이션 배너 */}
      <header className="border-b border-[#D1E5E3] bg-gradient-to-r from-[#DCF0DE] via-[#E5F2EC] to-[#D6ECF9] text-[#1C383B]">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/60 px-2.5 py-0.5 text-[11px] font-semibold text-[#2C5A52]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E57399]" />
              개선의견 임시 접수창 (~2.2 화)
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#163438] sm:text-3xl">
              <Link href="/" className="hover:opacity-85">
                ajoa 소식통
              </Link>{" "}
              · 접수 및 진행 현황
            </h1>
            <p className="mt-1 text-xs font-medium text-[#36565C] sm:text-sm">
              남겨주신 소중한 의견을 검토하여 3.1(월) 오후 1시 1차 오픈에
              반영하겠습니다.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={GOOGLE_FORM_VIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-fit shrink-0 rounded-full bg-[#2F6A3B] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#24542E]"
            >
              의견 작성하기 ↗
            </a>
            <Link
              href="/"
              className="w-fit shrink-0 rounded-full border border-white/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#1C383B] transition-colors hover:bg-white"
            >
              ← 홈으로
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-5 py-5 sm:px-6 sm:py-6">
        {/* 상태 필터 버튼 + 새로고침 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["전체", "대기", "반영", "미반영"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  filterStatus === status
                    ? "bg-slate-800 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              총 {visibleEntries.length}건
            </span>
            <button
              type="button"
              onClick={() => void loadSheetEntries()}
              disabled={loading}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-60"
            >
              {loading ? "불러오는 중..." : "새로고침"}
            </button>
          </div>
        </div>

        {/* 오류 안내 */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {/* 진행 현황 표 */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_-4px_rgba(15,41,74,0.06)]">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-bold text-slate-600">
                <th className="w-28 px-4 py-3">요구일</th>
                <th className="w-28 px-3 py-3">분류</th>
                <th className="px-3 py-3">요구 내용</th>
                <th className="w-24 px-3 py-3 text-center">반영여부</th>
                <th className="w-28 px-3 py-3">반영일</th>
                <th className="px-4 py-3">반영 내용</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    구글 시트에서 최신 접수 현황을 불러오는 중입니다...
                  </td>
                </tr>
              ) : visibleEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    아직 접수된 개선의견이 없습니다. 첫 의견을 남겨 주세요!
                  </td>
                </tr>
              ) : (
                visibleEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {entry.requestedAt}
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-slate-700">
                      {entry.category}
                    </td>
                    <td className="px-3 py-3 text-[13px] font-medium whitespace-pre-line text-slate-900">
                      {entry.content}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusBadge status={entry.status} />
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600 tabular-nums">
                      {entry.appliedAt}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {entry.note}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-slate-400">
          * Google 시트와 실시간 읽기 전용으로 연동되어 있으며, 수정·삭제
          권한은 운영자에게만 있습니다.
        </p>
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto max-w-5xl px-5 py-4 text-xs text-slate-500 sm:px-6">
          <span className="font-bold text-slate-800">ajoa 소식통</span> ·
          개선의견 접수 진행 현황 (Google Forms · Sheets 연동)
        </div>
      </footer>
    </div>
  );
}
