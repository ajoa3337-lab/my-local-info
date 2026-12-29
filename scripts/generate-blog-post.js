const fs = require("node:fs");
const path = require("node:path");

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
const DATA_FILE_PATH = path.join(
  process.cwd(),
  "public",
  "data",
  "local-info.json",
);
const POSTS_DIR = path.join(process.cwd(), "src", "content", "posts");

function getTodayDateKST() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function sanitizeSlug(raw) {
  const cleaned = String(raw ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "local-info";
}

function escapeYamlString(value) {
  const singleLine = String(value ?? "")
    .replace(/\r?\n/g, " ")
    .replace(/"/g, '\\"')
    .trim();
  return `"${singleLine}"`;
}

function extractJsonObject(text) {
  const cleaned = String(text)
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) {
      throw new Error("Gemini 응답에서 유효한 JSON 객체를 찾을 수 없습니다.");
    }
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

function getExistingPostsText() {
  if (!fs.existsSync(POSTS_DIR)) {
    fs.mkdirSync(POSTS_DIR, { recursive: true });
    return "";
  }
  const files = fs.readdirSync(POSTS_DIR).filter((name) => name.endsWith(".md"));
  return files
    .map((file) => fs.readFileSync(path.join(POSTS_DIR, file), "utf-8"))
    .join("\n");
}

function pickTargetItem(items, existingText, today) {
  // 최신 항목부터 확인 (유효 기간이 안 지난 항목 우선)
  const validItems = items.filter((item) => {
    const end = String(item.endDate ?? "").trim();
    if (!end || end === "상시") return true;
    if (/^\d{4}-\d{2}-\d{2}$/.test(end)) return end >= today;
    return true;
  });

  const sortedValid = [...validItems].sort((a, b) =>
    String(b.startDate ?? "").localeCompare(String(a.startDate ?? "")),
  );

  const unseen = sortedValid.find((item) => {
    const name = String(item.name ?? "").trim();
    return name.length > 0 && !existingText.includes(name);
  });

  return unseen || null;
}

function buildUniqueFilePath(today, slug) {
  let candidate = path.join(POSTS_DIR, `${today}-${slug}.md`);
  let counter = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(POSTS_DIR, `${today}-${slug}-${counter}.md`);
    counter += 1;
  }
  return candidate;
}

async function generatePostWithGemini(item, geminiApiKey, today) {
  const prompt = `아래 생활/공공데이터 1건을 바탕으로 한국어 블로그 글을 작성하고, 반드시 JSON 객체로만 출력해줘.

출력 JSON 형식:
{
  "slug": "영문-소문자-키워드-2개",
  "title": "친근하고 명확한 블로그 제목",
  "summary": "한 줄 요약 (40~80자)",
  "category": "정보",
  "tags": ["태그1", "태그2", "태그3"],
  "content": "마크다운 본문 (800자 이상, 친근한 블로그 톤, 추천·확인 이유 3가지 포함, 소제목 ##/### 사용, 과장 금지)"
}

주의사항:
- 반드시 JSON 객체만 출력하고 다른 설명은 절대 붙이지 마.
- chrome-extension:// 이미지나 가짜 이미지 링크는 절대 넣지 마.
- 공식 URL이 http 또는 https로 시작하면 본문 하단에 참고 출처 링크로 넣어줘.
- 사실 정보(대상, 기간, 장소/기관)는 주어진 데이터 범위를 벗어나 지어내지 마.

오늘 날짜: ${today}
데이터:
${JSON.stringify(item, null, 2)}`;

  const url = `${GEMINI_ENDPOINT}?key=${encodeURIComponent(geminiApiKey)}`;
  let response;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });

    if (response.ok) break;
    if ((response.status === 503 || response.status === 429) && attempt < 3) {
      console.log(
        `Gemini API 일시 혼잡(HTTP ${response.status}), ${attempt * 3}초 후 재시도 (${attempt}/3)...`,
      );
      await new Promise((resolve) => setTimeout(resolve, attempt * 3000));
      continue;
    }
    break;
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `Gemini API 요청 실패: HTTP ${response.status} ${response.statusText} ${errorBody}`.trim(),
    );
  }

  const result = await response.json();
  const parts = result?.candidates?.[0]?.content?.parts ?? [];
  const responseText =
    parts.find((part) => !part.thought && typeof part.text === "string")
      ?.text ?? parts.find((part) => typeof part.text === "string")?.text;

  if (!responseText) {
    throw new Error("Gemini API 응답에서 생성된 텍스트를 찾을 수 없습니다.");
  }

  return extractJsonObject(responseText);
}

async function main() {
  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    throw new Error("환경변수 GEMINI_API_KEY가 설정되지 않았습니다.");
  }

  const rawFile = fs.readFileSync(DATA_FILE_PATH, "utf-8");
  const parsedFile = JSON.parse(rawFile);
  const items = Array.isArray(parsedFile)
    ? parsedFile
    : Array.isArray(parsedFile.items)
      ? parsedFile.items
      : [];

  const today = getTodayDateKST();
  const existingText = getExistingPostsText();
  const targetItem = pickTargetItem(items, existingText, today);

  if (!targetItem) {
    console.log("새로 작성할 블로그 글 대상이 없습니다");
    return;
  }

  const generated = await generatePostWithGemini(
    targetItem,
    geminiApiKey,
    today,
  );

  const slug = sanitizeSlug(generated.slug);
  const title = String(generated.title || targetItem.name).trim();
  const summary = String(generated.summary || targetItem.summary || "").trim();
  const category = String(generated.category || "정보").trim();
  const tags = Array.isArray(generated.tags)
    ? generated.tags
        .map((tag) => String(tag).trim())
        .filter((tag) => tag.length > 0)
        .slice(0, 5)
    : ["생활정보", "ajoa소식통"];
  const body = String(generated.content || "").trim();

  if (!body) {
    throw new Error("Gemini가 생성한 블로그 본문이 비어 있습니다.");
  }

  const endDate = String(targetItem.endDate ?? "").trim();
  const hasRealEndDate = /^\d{4}-\d{2}-\d{2}$/.test(endDate);

  const frontmatterLines = [
    "---",
    `title: ${escapeYamlString(title)}`,
    `date: ${today}`,
    ...(hasRealEndDate ? [`endDate: ${endDate}`] : []),
    `summary: ${escapeYamlString(summary)}`,
    `category: ${escapeYamlString(category)}`,
    `tags: [${tags.map((tag) => escapeYamlString(tag)).join(", ")}]`,
    "---",
    "",
  ];

  const outputPath = buildUniqueFilePath(today, slug);
  fs.writeFileSync(
    outputPath,
    `${frontmatterLines.join("\n")}\n${body}\n`,
    "utf-8",
  );

  console.log(`새 블로그 글을 생성했습니다: ${path.basename(outputPath)}`);
}

main().catch((error) => {
  console.error("블로그 글 생성 중 오류가 발생했습니다:", error.message);
  process.exitCode = 1;
});
