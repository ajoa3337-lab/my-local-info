import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getLocalInfoData } from "@/lib/local-info";
import { getAllPosts, getPostBySlug } from "@/lib/posts";

export const dynamicParams = false;

const PLACEHOLDER_SLUG = "__placeholder__";

// 빌드 시 src/content/posts/의 모든 .md 글에 대한 정적 HTML 경로 생성
export function generateStaticParams() {
  const posts = getAllPosts();

  if (posts.length === 0) {
    return [{ slug: PLACEHOLDER_SLUG }];
  }

  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  if (slug === PLACEHOLDER_SLUG) {
    return { title: "글을 찾을 수 없습니다 | 우리 동네 소식통" };
  }

  const post = getPostBySlug(slug);

  if (!post) {
    return { title: "글을 찾을 수 없습니다 | 우리 동네 소식통" };
  }

  return {
    title: `${post.title} | 우리 동네 소식통`,
    description: post.summary,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (slug === PLACEHOLDER_SLUG) {
    notFound();
  }

  const data = getLocalInfoData();
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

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
          <div className="flex items-center gap-2">
            <Link
              href="/blog"
              className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-xs transition-colors hover:bg-white/30"
            >
              ← 블로그 목록
            </Link>
          </div>
        </div>
      </header>

      {/* 블로그 상세 본문 */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-5 sm:px-6 sm:py-6">
        <article className="rounded-2xl border border-slate-200/90 border-t-4 border-t-sky-500 bg-white p-5 shadow-[0_6px_24px_-8px_rgba(15,41,74,0.10)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700 ring-1 ring-inset ring-sky-200/80">
              {post.category}
            </span>
            {post.date && (
              <time
                dateTime={post.date}
                className="text-xs font-medium text-slate-500 tabular-nums"
              >
                {post.date.replaceAll("-", ".")}
              </time>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {post.title}
          </h1>

          {post.summary && (
            <p className="mt-2 text-sm leading-relaxed text-slate-500 sm:text-[15px]">
              {post.summary}
            </p>
          )}

          {post.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-slate-100 pt-6">
            <div className="prose prose-slate max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-a:text-sky-600 prose-a:no-underline hover:prose-a:underline">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {post.content}
              </ReactMarkdown>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Link
              href="/blog"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              ← 블로그 목록으로
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-700"
            >
              메인 페이지로 →
            </Link>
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
