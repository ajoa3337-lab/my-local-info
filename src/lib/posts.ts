import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const postsDirectory = path.join(process.cwd(), "src", "content", "posts");

export type BlogPostMeta = {
  slug: string;
  title: string;
  date: string;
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

  return {
    slug,
    title: typeof data.title === "string" ? data.title : slug,
    date: normalizeDate(data.date),
    summary: typeof data.summary === "string" ? data.summary : "",
    category: typeof data.category === "string" ? data.category : "생활 정보",
    tags: normalizeTags(data.tags),
    content,
  };
}

// src/content/posts/ 폴더의 모든 .md 글 목록을 최신 날짜순으로 반환
export function getAllPosts(): BlogPostMeta[] {
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  const fileNames = fs
    .readdirSync(postsDirectory)
    .filter((fileName) => fileName.endsWith(".md"));

  return fileNames
    .map((fileName) => {
      const { slug, title, date, summary, category, tags } =
        parsePostFile(fileName);
      return { slug, title, date, summary, category, tags };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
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
