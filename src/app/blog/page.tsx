import type { Metadata } from "next";
import Link from "next/link";
import DailyHealingBoard from "@/components/DailyHealingBoard";
import FontScaleToggle from "@/components/FontScaleToggle";
import {
  formatUpdatedAt,
  getLatestUpdatedIso,
  getLocalInfoData,
  getTodayKST,
} from "@/lib/local-info";
import { getAllPosts, isPostOutdated } from "@/lib/posts";

export const metadata: Metadata = {
  title: "블로그 | ajoa 소식통",
  description:
    "성남시 야탑동 새벽 5시 기준 오늘의 하늘·날씨·절기·제철·문화 처방·옷차림·삶의 여정과 기록을 나누는 ajoa 소식통 블로그입니다.",
  alternates: {
    canonical: "/blog/",
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "ajoa 소식통",
    title: "블로그 | ajoa 소식통",
    description:
      "관심사와 일상·자격증·생활 정보를 자유롭게 기록하는 ajoa 소식통 개인 블로그입니다.",
    url: "/blog/",
    images: ["/og-image.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "블로그 | ajoa 소식통",
    description:
      "관심사와 일상·자격증·생활 정보를 자유롭게 기록하는 ajoa 소식통 개인 블로그입니다.",
    images: ["/og-image.jpg"],
  },
};

export default function BlogListPage() {
  const data = getLocalInfoData();
  const today = getTodayKST();
  const posts = getAllPosts();
  const benefitCount = data.items.filter((item) => item.category === "혜택").length;
  const eventCount = data.items.filter(
    (item) => item.category === "행사" || item.category === "교육",
  ).length;
  const latestUpdatedIso = getLatestUpdatedIso(data.lastUpdated);
  const updatedText = formatUpdatedAt(latestUpdatedIso);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7F8]">
      {/* 상단 타이틀 영역: 홈과 완전히 동일한 구조 (배지 3개 + 우측 하단 업데이트 시각) */}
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DEC9B3] bg-[#F7F1E9] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E4F35]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#9E7855]" />
              오늘의 하루 노트 · 블로그
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#163438] sm:text-4xl">
              <Link href="/" className="hover:opacity-85">
                ajoa 소식통
              </Link>
            </h1>
            <p className="mt-1 text-sm font-medium text-[#36565C]">
              하늘·절기·날씨·제철·문화 처방·옷차림·삶의 여정을 매일 새벽 5시에 전해 드립니다.
            </p>
          </div>

          {/* 우측 요약 배지 3개 + 업데이트 시각 */}
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/#benefits"
                className="min-w-[76px] rounded-xl border border-[#B8DBBD] bg-[#EEF7EF] px-3 py-2 text-center shadow-xs transition-colors hover:bg-[#E2F2E4]"
              >
                <span className="block text-[10px] font-semibold text-[#2B6436]">
                  지원금·혜택
                </span>
                <span className="block text-base leading-tight font-extrabold text-[#1E4A28] tabular-nums">
                  {benefitCount}건
                </span>
              </Link>
              <Link
                href="/#events"
                className="min-w-[76px] rounded-xl border border-[#B8D7ED] bg-[#ECF5FC] px-3 py-2 text-center shadow-xs transition-colors hover:bg-[#DFEFFA]"
              >
                <span className="block text-[10px] font-semibold text-[#1F5E8A]">
                  교육·신청
                </span>
                <span className="block text-base leading-tight font-extrabold text-[#164262] tabular-nums">
                  {eventCount}건
                </span>
              </Link>
              <Link
                href="/blog"
                className="min-w-[76px] rounded-xl border-2 border-[#A8825E] bg-[#F7F1E9] px-3 py-2 text-center shadow-xs"
              >
                <span className="block text-[10px] font-bold text-[#6E4F35]">
                  블로그
                </span>
                <span className="block text-base leading-tight font-extrabold text-[#4E3520] tabular-nums">
                  {posts.length}건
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

      {/* 본문: 5개 그룹 오늘의 하루 노트 + 기존 블로그 글 목록 */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-5 py-4 sm:px-6 sm:py-5">
        <DailyHealingBoard initialDateStr={today} />

        <section aria-label="기록 및 큐레이션 글">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-[#9E7855]" />
              <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                기록 · 큐레이션 글
              </h2>
            </div>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline"
            >
              ← 홈으로 돌아가기
            </Link>
          </div>

        {posts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-bold text-slate-800">
              아직 등록된 블로그 글이 없습니다.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              곧 유용한 개인 기록 글이 올라올 예정입니다.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {posts.map((post) => {
              const outdated = isPostOutdated(post, today);

              return (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className={`block rounded-xl border px-3.5 py-2 leading-snug shadow-[0_1px_6px_-4px_rgba(25,45,60,0.08)] transition-all duration-150 ${
                    outdated
                      ? "border-slate-300 bg-[#F1F3F5] hover:border-slate-400"
                      : "border-[#DCC9B4] bg-[#FBF7F2] hover:border-[#C2A485] hover:shadow-[0_6px_18px_-8px_rgba(130,92,58,0.20)]"
                  }`}
                >
                  {/* 1줄: 제목 (좌) / 만료 안내 + 작성일 (우) */}
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <h3
                      className={`min-w-0 truncate text-[14.5px] font-bold tracking-tight ${
                        outdated ? "text-slate-700" : "text-slate-900"
                      }`}
                    >
                      {post.title}
                    </h3>
                    <div className="flex shrink-0 items-center gap-2 text-[11px] tabular-nums">
                      {outdated && (
                        <span className="font-bold text-red-600">
                          최신 정보 확인 요망
                        </span>
                      )}
                      {post.date && (
                        <time
                          dateTime={post.date}
                          className="font-medium text-slate-600"
                        >
                          {post.date.replaceAll("-", ".")}
                        </time>
                      )}
                    </div>
                  </div>

                  {/* 2줄: 한 줄 핵심 요약 */}
                  {post.summary && (
                    <p className="mt-0.5 truncate text-[12.5px] text-slate-700">
                      {post.summary}
                    </p>
                  )}

                  {/* 3줄: 분류 · 태그 (작은 글씨) */}
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    <span className="font-semibold text-[#6E4F35]">
                      {post.category}
                    </span>
                    {post.tags.length > 0 && (
                      <>
                        <span className="mx-1.5 text-slate-300">|</span>
                        {post.tags.map((tag) => `#${tag}`).join(" ")}
                      </>
                    )}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
        </section>
      </main>

      {/* 슬림 푸터 */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-5 py-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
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
