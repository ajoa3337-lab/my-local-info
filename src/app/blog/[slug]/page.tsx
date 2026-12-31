import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  formatUpdatedAt,
  getLatestUpdatedIso,
  getLocalInfoData,
  getTodayKST,
} from "@/lib/local-info";
import { getAllPosts, getPostBySlug, isPostOutdated } from "@/lib/posts";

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
    return { title: "글을 찾을 수 없습니다 | ajoa 소식통" };
  }

  const post = getPostBySlug(slug);

  if (!post) {
    return { title: "글을 찾을 수 없습니다 | ajoa 소식통" };
  }

  const pageTitle = `${post.title} | ajoa 소식통`;
  const pageUrl = `/blog/${slug}/`;

  return {
    title: pageTitle,
    description: post.summary,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      type: "article",
      locale: "ko_KR",
      siteName: "ajoa 소식통",
      title: pageTitle,
      description: post.summary,
      url: pageUrl,
      ...(post.date ? { publishedTime: post.date } : {}),
    },
    twitter: {
      card: "summary",
      title: pageTitle,
      description: post.summary,
    },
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
  const latestUpdatedIso = getLatestUpdatedIso(data.lastUpdated);
  const updatedText = formatUpdatedAt(latestUpdatedIso);

  if (!post) {
    notFound();
  }

  const outdated = isPostOutdated(post, getTodayKST());
  const postUrl = `https://ajoa.pages.dev/blog/${slug}/`;
  const postJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.summary,
        inLanguage: "ko-KR",
        url: postUrl,
        ...(post.date ? { datePublished: post.date } : {}),
        publisher: {
          "@type": "Organization",
          name: "ajoa 소식통",
          url: "https://ajoa.pages.dev/",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "홈",
            item: "https://ajoa.pages.dev/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "블로그",
            item: "https://ajoa.pages.dev/blog/",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: postUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7F8]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(postJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* 상단 연두색 → 하늘색 그라데이션 헤더 */}
      <header className="border-b border-[#D1E5E3] bg-gradient-to-r from-[#DCF0DE] via-[#E5F2EC] to-[#D6ECF9] text-[#1C383B]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
          <Link
            href="/"
            className="text-base font-extrabold tracking-tight text-[#163438] hover:opacity-85 sm:text-lg"
          >
            ajoa 소식통
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/blog"
              className="rounded-full border border-[#DCC9B4] bg-[#F7F1E9] px-3 py-1 text-xs font-semibold text-[#5C4028] transition-colors hover:bg-[#EFE5D8]"
            >
              ← 블로그 목록
            </Link>
          </div>
        </div>
      </header>

      {/* 블로그 상세 본문 */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-5 sm:px-6 sm:py-6">
        <article
          className={`rounded-2xl border p-5 shadow-[0_6px_24px_-8px_rgba(30,55,75,0.10)] sm:p-8 ${
            outdated
              ? "border-slate-300 border-t-4 border-t-slate-400 bg-[#F8F9FA]"
              : "border-[#DCC9B4] border-t-4 border-t-[#9E7855] bg-[#FDFBF8]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                outdated
                  ? "bg-slate-200/80 text-slate-600 ring-slate-300"
                  : "bg-[#F4EAE0] text-[#6E4F35] ring-[#DEC9B3]"
              }`}
            >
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

          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {post.title}
            </h1>
            {outdated && (
              <span className="shrink-0 text-xs font-bold text-red-600">
                최신 정보 확인 요망
              </span>
            )}
          </div>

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
              className="inline-flex items-center justify-center rounded-xl border border-[#DCC9B4] bg-[#F7F1E9] px-4 py-2.5 text-sm font-semibold text-[#5C4028] transition-colors hover:bg-[#EFE5D8]"
            >
              ← 블로그 목록으로
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-[#9E7855] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#846243]"
            >
              메인 페이지로 →
            </Link>
          </div>
        </article>
      </main>

      {/* 슬림 푸터 */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-4xl flex-col gap-2 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>
              <span className="font-bold text-slate-900">ajoa 소식통</span> ·
              데이터 출처: {data.source}
            </p>
            <nav className="flex flex-wrap items-center gap-3" aria-label="사이트 안내 메뉴">
              <Link href="/about" className="hover:text-slate-900 hover:underline">
                사이트 소개
              </Link>
              <Link href="/privacy" className="hover:text-slate-900 hover:underline">
                개인정보처리방침
              </Link>
              <Link href="/feedback" className="hover:text-slate-900 hover:underline">
                개선의견 현황
              </Link>
            </nav>
          </div>
          <p className="tabular-nums">
            마지막 업데이트:{" "}
            <time dateTime={latestUpdatedIso}>{updatedText}</time>
          </p>
        </div>
      </footer>
    </div>
  );
}
