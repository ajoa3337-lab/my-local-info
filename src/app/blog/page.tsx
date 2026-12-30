import type { Metadata } from "next";
import Link from "next/link";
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
    "성남시·경기도 행사, 축제, 지원금 및 생활 정보를 알기 쉽게 정리한 블로그입니다.",
  alternates: {
    canonical: "/blog/",
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "ajoa 소식통",
    title: "블로그 | ajoa 소식통",
    description:
      "성남시·경기도 행사, 축제, 지원금 및 생활 정보를 알기 쉽게 정리한 블로그입니다.",
    url: "/blog/",
  },
  twitter: {
    card: "summary",
    title: "블로그 | ajoa 소식통",
    description:
      "성남시·경기도 행사, 축제, 지원금 및 생활 정보를 알기 쉽게 정리한 블로그입니다.",
  },
};

export default function BlogListPage() {
  const data = getLocalInfoData();
  const today = getTodayKST();
  const posts = getAllPosts();
  const latestUpdatedIso = getLatestUpdatedIso(data.lastUpdated);
  const updatedText = formatUpdatedAt(latestUpdatedIso);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7F8]">
      {/* 상단 담백한 연두색 → 하늘색 그라데이션 헤더 */}
      <header className="border-b border-[#D1E5E3] bg-gradient-to-r from-[#DCF0DE] via-[#E5F2EC] to-[#D6ECF9] text-[#1C383B]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-5 sm:px-6 sm:py-6">
          <div>
            <Link
              href="/"
              className="text-xl font-extrabold tracking-tight text-[#163438] hover:opacity-85 sm:text-2xl"
            >
              ajoa 소식통
            </Link>
            <p className="mt-1 text-xs font-medium text-[#36565C] sm:text-sm">
              관심사와 일상·자격증·생활 이야기를 자유롭게 기록하는 개인 블로그입니다.
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-[#1C383B] transition-colors hover:bg-white"
          >
            ← 홈으로
          </Link>
        </div>
      </header>

      {/* 고정 네비게이션 바 */}
      <nav
        aria-label="페이지 메뉴"
        className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 sm:px-6">
          <div className="flex items-center gap-5 text-xs font-bold sm:gap-6 sm:text-sm">
            <Link
              href="/"
              className="border-b-2 border-transparent py-2.5 text-slate-600 transition-colors hover:text-slate-900"
            >
              홈
            </Link>
            <Link
              href="/blog"
              className="border-b-2 border-[#4E965E] py-2.5 text-slate-900"
            >
              블로그{" "}
              <span className="ml-0.5 text-[#3B824B] tabular-nums">
                {posts.length}
              </span>
            </Link>
          </div>
          <span className="py-1 text-[11px] font-medium text-slate-500 tabular-nums sm:py-0">
            업데이트 {updatedText}
          </span>
        </div>
      </nav>

      {/* 블로그 글 목록: 최신 유효한 글이 좌측 상단에 먼저 표시 */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-6 sm:px-6 sm:py-7">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#3A84B5]" />
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              블로그 글 목록
            </h1>
          </div>
          <span className="rounded-full bg-[#E2F1FB] px-2.5 py-0.5 text-xs font-semibold text-[#1E608D] ring-1 ring-inset ring-[#C1DFEF] tabular-nums">
            총 {posts.length}편
          </span>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-[#B8D7ED] bg-[#F0F7FC] p-10 text-center shadow-[0_4px_14px_-6px_rgba(30,55,75,0.10)]">
            <p className="text-base font-bold text-slate-800">
              아직 등록된 블로그 글이 없습니다.
            </p>
            <p className="mt-1.5 text-sm text-slate-600">
              곧 유용한 우리 동네 소식 글이 업데이트될 예정입니다.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2D76A8] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1E608D]"
            >
              지원금·행사 보러가기 →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {posts.map((post) => {
              const outdated = isPostOutdated(post, today);

              return (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className={`group flex h-full flex-col justify-between gap-3 rounded-2xl border p-5 shadow-[0_4px_14px_-6px_rgba(30,55,75,0.10)] transition-all duration-200 hover:-translate-y-0.5 ${
                    outdated
                      ? "border-slate-300 bg-[#F1F3F5] hover:border-slate-400 hover:shadow-[0_10px_24px_-10px_rgba(71,85,105,0.18)]"
                      : "border-[#B8D7ED] bg-[#F0F7FC] hover:border-[#85BBE0] hover:shadow-[0_10px_24px_-10px_rgba(45,118,168,0.22)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                          outdated
                            ? "bg-slate-200/80 text-slate-600 ring-slate-300"
                            : "bg-[#DFEFFA] text-[#1D5F8A] ring-[#C1DFEF]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            outdated ? "bg-slate-400" : "bg-[#3A84B5]"
                          }`}
                        />
                        {post.category}
                      </span>
                      {post.date && (
                        <time
                          dateTime={post.date}
                          className="text-[11px] font-medium text-slate-600 tabular-nums"
                        >
                          {post.date.replaceAll("-", ".")}
                        </time>
                      )}
                    </div>

                    {/* 제목 + 지난 정보 시 우측 붉은색 안내 */}
                    <div className="mt-2.5 flex items-start justify-between gap-2">
                      <h2
                        className={`min-w-0 text-base font-bold tracking-tight transition-colors sm:text-[17px] ${
                          outdated
                            ? "text-slate-700 group-hover:text-slate-900"
                            : "text-slate-900 group-hover:text-[#1A567F]"
                        }`}
                      >
                        {post.title}
                      </h2>
                      {outdated && (
                        <span className="shrink-0 pt-0.5 text-[11px] font-bold text-red-600">
                          최신 정보 확인 요망
                        </span>
                      )}
                    </div>

                    {post.summary && (
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-700">
                        {post.summary}
                      </p>
                    )}
                  </div>

                  <div
                    className={`flex items-center justify-between gap-2 border-t pt-3 ${
                      outdated ? "border-slate-300/80" : "border-[#D5E8F5]"
                    }`}
                  >
                    <div className="flex min-w-0 flex-wrap gap-1.5">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                            outdated
                              ? "bg-slate-200/80 text-slate-600"
                              : "bg-white/80 text-[#1E608D] ring-1 ring-[#D0E6F5]"
                          }`}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold transition-transform group-hover:translate-x-0.5 ${
                        outdated ? "text-slate-600" : "text-[#1E608D]"
                      }`}
                    >
                      읽기 →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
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
