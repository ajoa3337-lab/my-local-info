import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const postsDirectory = path.join(process.cwd(), "src", "content", "posts");

export type BlogPostMeta = {
  slug: string;
  title: string;
  date: string;
  endDate?: string;
  summary: string;
  category: string;
  tags: string[];
};

export type BlogPost = BlogPostMeta & {
  content: string;
};

// frontmatter의 date가 Date 객체이거나 문자열일 때 YYYY-MM-DD 문자열로 변환
function normalizeDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    const day = String(value.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
    return trimmed;
  }

  return "";
}

function normalizeTags(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((tag) => String(tag).trim())
      .filter((tag) => tag.length > 0);
  }
  if (typeof value === "string" && value.trim().length > 0) {
    return value
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);
  }
  return [];
}

function parsePostFile(fileName: string): BlogPost {
  const slug = fileName.replace(/\.md$/, "");
  const fullPath = path.join(postsDirectory, fileName);
  const fileContents = fs.readFileSync(fullPath, "utf-8");
  const { data, content } = matter(fileContents);
  const normalizedEndDate = normalizeDate(data.endDate);

  return {
    slug,
    title: typeof data.title === "string" ? data.title : slug,
    date: normalizeDate(data.date),
    ...(normalizedEndDate ? { endDate: normalizedEndDate } : {}),
    summary: typeof data.summary === "string" ? data.summary : "",
    category: typeof data.category === "string" ? data.category : "생활 정보",
    tags: normalizeTags(data.tags),
    content,
  };
}

// 한국 시간(KST) 기준 오늘 날짜 (YYYY-MM-DD)
function getTodayKST(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

// 종료일이 지났거나 작성 후 90일(약 3개월)이 지난 글을 "지난 정보"로 판별
export function isPostOutdated(
  post: BlogPostMeta,
  today: string = getTodayKST(),
  maxAgeDays = 90,
): boolean {
  if (post.endDate && /^\d{4}-\d{2}-\d{2}$/.test(post.endDate)) {
    return post.endDate < today;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(post.date)) {
    const postTime = Date.parse(`${post.date}T00:00:00Z`);
    const todayTime = Date.parse(`${today}T00:00:00Z`);
    const diffDays = (todayTime - postTime) / (1000 * 60 * 60 * 24);
    return diffDays > maxAgeDays;
  }

  return false;
}

// src/content/posts/ 폴더의 모든 .md 글 목록을 "유효한 최신글 우선"으로 정렬해 반환
export function getAllPosts(): BlogPostMeta[] {
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  const today = getTodayKST();
  const fileNames = fs
    .readdirSync(postsDirectory)
    .filter((fileName) => fileName.endsWith(".md"));

  return fileNames
    .map((fileName) => {
      const { slug, title, date, endDate, summary, category, tags } =
        parsePostFile(fileName);
      return {
        slug,
        title,
        date,
        ...(endDate ? { endDate } : {}),
        summary,
        category,
        tags,
      };
    })
    .sort((a, b) => {
      const aOutdated = isPostOutdated(a, today);
      const bOutdated = isPostOutdated(b, today);
      if (aOutdated !== bOutdated) {
        return aOutdated ? 1 : -1;
      }

      const dateDiff = b.date.localeCompare(a.date);
      if (dateDiff !== 0) {
        return dateDiff;
      }

      return a.slug.localeCompare(b.slug);
    });
}

// slug로 특정 블로그 글 하나(본문 포함) 반환
export function getPostBySlug(slug: string): BlogPost | undefined {
  if (!fs.existsSync(postsDirectory)) {
    return undefined;
  }

  const fileName = `${slug}.md`;
  const fullPath = path.join(postsDirectory, fileName);

  if (!fs.existsSync(fullPath)) {
    return undefined;
  }

  return parsePostFile(fileName);
}
