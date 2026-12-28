import type { Metadata } from "next";
import Link from "next/link";
import { getLocalInfoData } from "@/lib/local-info";
import { getAllPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "블로그 | 우리 동네 소식통",
  description:
    "성남시·경기도 행사, 축제, 지원금 및 생활 정보를 알기 쉽게 정리한 블로그입니다.",
};

export default function BlogListPage() {
  const data = getLocalInfoData();
  const posts = getAllPosts();

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F6FA]">
      {/* 상단 슬림 하늘색 그라데이션 헤더 */}
      <header className="bg-gradient-to-r from-[#0EA5E9] via-[#38BDF8] to-[#60A5FA] text-white shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-5 sm:px-6 sm:py-6">
          <div>
            <Link
              href="/"
              className="text-xl font-extrabold tracking-tight hover:opacity-90 sm:text-2xl"
            >
              우리 동네 소식통
            </Link>
            <p className="mt-1 text-xs font-medium text-sky-50/95 sm:text-sm">
              {data.region} 행사·지원금 소식을 쉽게 풀어쓴 블로그 글 모음입니다.
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-xs transition-colors hover:bg-white/30"
          >
            ← 홈으로
          </Link>
        </div>
      </header>

      {/* 고정 네비게이션 바 */}
      <nav
        aria-label="페이지 메뉴"
        className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 sm:px-6">
          <div className="flex items-center gap-5 text-xs font-bold sm:gap-6 sm:text-sm">
            <Link
              href="/"
              className="border-b-2 border-transparent py-2.5 text-slate-500 transition-colors hover:text-slate-900"
            >
              홈
            </Link>
            <Link
              href="/blog"
              className="border-b-2 border-[#03C75A] py-2.5 text-slate-900"
            >
              블로그{" "}
              <span className="ml-0.5 text-[#03C75A] tabular-nums">
                {posts.length}
              </span>
            </Link>
          </div>
        </div>
      </nav>

      {/* 블로그 글 목록 */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-6 sm:px-6 sm:py-8">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-sky-500" />
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              블로그 글 목록
            </h1>
          </div>
          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-200/70 tabular-nums">
            총 {posts.length}편
          </span>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center shadow-[0_4px_16px_-6px_rgba(15,41,74,0.08)]">
            <p className="text-base font-bold text-slate-800">
              아직 등록된 블로그 글이 없습니다.
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              곧 유용한 우리 동네 소식 글이 업데이트될 예정입니다.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-sky-700"
            >
              행사·혜택 보러가기 →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {posts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex h-full flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_16px_-6px_rgba(15,41,74,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-[0_12px_28px_-10px_rgba(2,132,199,0.22)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200/70">
                      {post.category}
                    </span>
                    {post.date && (
                      <time
                        dateTime={post.date}
                        className="text-[11px] font-medium text-slate-400 tabular-nums"
                      >
                        {post.date.replaceAll("-", ".")}
                      </time>
                    )}
                  </div>

                  <h2 className="mt-2.5 text-base font-bold tracking-tight text-slate-900 transition-colors group-hover:text-sky-700 sm:text-lg">
                    {post.title}
                  </h2>

                  {post.summary && (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {post.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex min-w-0 flex-wrap gap-1.5">
                    {post.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <span className="shrink-0 text-xs font-bold text-sky-600 transition-transform group-hover:translate-x-0.5">
                    읽기 →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* 슬림 푸터 */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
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
