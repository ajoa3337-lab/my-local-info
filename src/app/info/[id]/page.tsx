import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatPeriod,
  getLocalInfoData,
  getLocalInfoItemById,
} from "@/lib/local-info";

// 정적 내보내기(output: "export")에서 없는 주소는 404로 처리
export const dynamicParams = false;

// 빌드할 때 local-info.json의 모든 id만큼 상세 페이지 HTML을 미리 생성
export function generateStaticParams() {
  const data = getLocalInfoData();
  return data.items.map((item) => ({ id: item.id }));
}

// 각 상세 페이지별 브라우저 탭 제목·설명 자동 설정
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const item = getLocalInfoItemById(id);

  if (!item) {
    return { title: "소식을 찾을 수 없습니다 | 우리 동네 소식통" };
  }

  return {
    title: `${item.name} | 우리 동네 소식통`,
    description: item.summary,
  };
}

export default async function InfoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = getLocalInfoData();
  const item = getLocalInfoItemById(id);

  if (!item) {
    notFound();
  }

  const isEvent = item.category === "행사";
  const isExternalLink =
    item.link.startsWith("http://") || item.link.startsWith("https://");
  const fullText = item.description ?? item.summary;

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F6FA]">
      {/* 상단 슬림 하늘색 그라데이션 헤더 */}
      <header className="bg-gradient-to-r from-[#0EA5E9] via-[#38BDF8] to-[#60A5FA] text-white shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
          <Link
            href="/"
            className="text-base font-extrabold tracking-tight hover:opacity-90 sm:text-lg"
          >
            우리 동네 소식통
          </Link>
          <Link
            href="/"
            className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-xs transition-colors hover:bg-white/30"
          >
            ← 목록으로
          </Link>
        </div>
      </header>

      {/* 상세 본문 영역: 한눈에 들어오는 컴팩트 카드 */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-5 sm:px-6 sm:py-6">
        <article
          className={`rounded-2xl bg-white p-5 shadow-[0_6px_24px_-8px_rgba(15,41,74,0.10)] sm:p-7 ${
            isEvent
              ? "border border-slate-200/90 border-t-4 border-t-sky-500"
              : "border-2 border-[#03C75A]"
          }`}
        >
          {/* 카테고리 & 제목 */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isEvent
                  ? "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/80"
                  : "bg-[#E8F8EF] text-[#028E40] ring-1 ring-inset ring-emerald-200/80"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isEvent ? "bg-sky-500" : "bg-[#03C75A]"
                }`}
              />
              {isEvent ? "행사 · 축제" : "지원금 · 혜택"}
            </span>
          </div>

          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {item.name}
          </h1>

          <p className="mt-1.5 text-sm leading-relaxed text-slate-500 sm:text-[15px]">
            {item.summary}
          </p>

          {/* 기간·장소·대상 3열 가로 요약 박스 */}
          <dl
            className={`mt-5 grid grid-cols-1 gap-3 rounded-xl p-4 sm:grid-cols-3 ${
              isEvent
                ? "bg-sky-50/70 ring-1 ring-inset ring-sky-100"
                : "bg-[#E8F8EF]/70 ring-1 ring-inset ring-emerald-100"
            }`}
          >
            <div>
              <dt
                className={`text-[11px] font-bold ${
                  isEvent ? "text-sky-700" : "text-[#028E40]"
                }`}
              >
                기간
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                {formatPeriod(item.startDate, item.endDate)}
              </dd>
            </div>
            <div>
              <dt
                className={`text-[11px] font-bold ${
                  isEvent ? "text-sky-700" : "text-[#028E40]"
                }`}
              >
                {isEvent ? "장소" : "신청처"}
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                {item.location}
              </dd>
            </div>
            <div>
              <dt
                className={`text-[11px] font-bold ${
                  isEvent ? "text-sky-700" : "text-[#028E40]"
                }`}
              >
                대상
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-slate-900">
                {item.target}
              </dd>
            </div>
          </dl>

          {/* 상세 설명 전문 */}
          <section className="mt-5 border-t border-slate-100 pt-5">
            <h2 className="text-base font-bold text-slate-900">상세 안내</h2>
            <div className="mt-2.5 space-y-3 text-sm leading-7 whitespace-pre-line text-slate-700 sm:text-[15px]">
              {fullText}
            </div>
          </section>

          {/* 하단 버튼 */}
          <div className="mt-6 flex flex-col gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              ← 목록으로 돌아가기
            </Link>

            <a
              href={item.link}
              target={isExternalLink ? "_blank" : undefined}
              rel={isExternalLink ? "noopener noreferrer" : undefined}
              className={`inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors ${
                isEvent
                  ? "bg-sky-600 hover:bg-sky-700"
                  : "bg-[#03C75A] hover:bg-[#02A94C]"
              }`}
            >
              자세히 보기 →
            </a>
          </div>
        </article>
      </main>

      {/* 슬림 푸터 */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-4xl flex-col gap-1 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <span className="font-bold text-slate-800">우리 동네 소식통</span> ·
            데이터 출처: {data.source}
          </p>
          <p className="tabular-nums">
            마지막 업데이트:{" "}
            <time dateTime={data.lastUpdated}>
              {data.lastUpdated.replaceAll("-", ".")}
            </time>
          </p>
        </div>
      </footer>
    </div>
  );
}
