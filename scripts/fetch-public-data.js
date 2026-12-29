const fs = require("node:fs");
const path = require("node:path");

const PUBLIC_DATA_ENDPOINT = "https://api.odcloud.kr/api/gov24/v3/serviceList";
const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
const DATA_FILE_PATH = path.join(
  process.cwd(),
  "public",
  "data",
  "local-info.json",
);

function getTodayDateString() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function getNowKSTIso() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return `${kst.toISOString().slice(0, 19)}+09:00`;
}

function buildServiceKeyParam(rawKey) {
  // 이미 인코딩된 인증키(% 포함)라면 중복 인코딩하지 않음
  return rawKey.includes("%") ? rawKey : encodeURIComponent(rawKey);
}

function includesKeyword(item, keyword) {
  const fields = [
    item["서비스명"],
    item["서비스목적요약"],
    item["지원대상"],
    item["소관기관명"],
  ];
  return fields.some(
    (value) => typeof value === "string" && value.includes(keyword),
  );
}

function filterByRegion(items) {
  const seongnamItems = items.filter((item) => includesKeyword(item, "성남"));
  if (seongnamItems.length > 0) {
    return seongnamItems;
  }

  const gyeonggiItems = items.filter((item) => includesKeyword(item, "경기"));
  if (gyeonggiItems.length > 0) {
    return gyeonggiItems;
  }

  return items;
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

function normalizeText(value) {
  return String(value ?? "").trim();
}

async function fetchPublicServices(apiKey) {
  const encodedKey = buildServiceKeyParam(apiKey);
  const url = `${PUBLIC_DATA_ENDPOINT}?page=1&perPage=20&returnType=JSON&serviceKey=${encodedKey}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `공공데이터포털 API 요청 실패: HTTP ${response.status} ${response.statusText}`,
    );
  }

  const json = await response.json();
  if (!Array.isArray(json.data)) {
    throw new Error("공공데이터포털 API 응답에 data 배열이 없습니다.");
  }

  return json.data;
}

async function transformWithGemini(rawItem, geminiApiKey, today) {
  const prompt = `아래 공공데이터 1건을 분석해서 JSON 객체로 변환해줘. 형식:
{id: 숫자, name: 서비스명, category: '행사' 또는 '혜택', startDate: 'YYYY-MM-DD', endDate: 'YYYY-MM-DD', location: 장소 또는 기관명, target: 지원대상, summary: 한줄요약, link: 상세URL}
category는 내용을 보고 행사/축제면 '행사', 지원금/서비스면 '혜택'으로 판단해.
startDate가 없으면 오늘 날짜, endDate가 없으면 '상시'로 넣어.
반드시 JSON 객체만 출력해. 다른 텍스트 없이.

오늘 날짜: ${today}
공공데이터:
${JSON.stringify(rawItem, null, 2)}`;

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
  const publicDataApiKey = process.env.PUBLIC_DATA_API_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY;

  if (!publicDataApiKey) {
    throw new Error("환경변수 PUBLIC_DATA_API_KEY가 설정되지 않았습니다.");
  }
  if (!geminiApiKey) {
    throw new Error("환경변수 GEMINI_API_KEY가 설정되지 않았습니다.");
  }

  // 기존 local-info.json 읽기
  const rawFile = fs.readFileSync(DATA_FILE_PATH, "utf-8");
  const parsedFile = JSON.parse(rawFile);
  const isObjectFormat =
    !Array.isArray(parsedFile) && Array.isArray(parsedFile.items);
  const existingItems = isObjectFormat ? parsedFile.items : parsedFile;

  if (!Array.isArray(existingItems)) {
    throw new Error("local-info.json의 항목 배열 형식을 확인할 수 없습니다.");
  }

  // [1단계] 공공데이터포털 API에서 데이터 가져오기 및 지역 필터링
  const fetchedItems = await fetchPublicServices(publicDataApiKey);
  const filteredItems = filterByRegion(fetchedItems);

  // [2단계] 기존 데이터(name 기준)와 비교하여 새로운 항목 찾기
  const existingNames = new Set(
    existingItems.map((item) => normalizeText(item.name)),
  );
  const newItemCandidate = filteredItems.find((item) => {
    const serviceName = normalizeText(item["서비스명"]);
    return serviceName.length > 0 && !existingNames.has(serviceName);
  });

  if (!newItemCandidate) {
    console.log("새로운 데이터가 없습니다");
    return;
  }

  // [3단계] Gemini AI로 새 항목 1개 가공
  const today = getTodayDateString();
  const processedItem = await transformWithGemini(
    newItemCandidate,
    geminiApiKey,
    today,
  );

  if (!processedItem || typeof processedItem !== "object") {
    throw new Error("Gemini가 반환한 데이터가 올바른 JSON 객체가 아닙니다.");
  }

  const finalItem = {
    ...processedItem,
    name: normalizeText(processedItem.name || newItemCandidate["서비스명"]),
    category: processedItem.category === "행사" ? "행사" : "혜택",
    startDate: normalizeText(processedItem.startDate) || today,
    endDate: normalizeText(processedItem.endDate) || "상시",
    location:
      normalizeText(processedItem.location) ||
      normalizeText(newItemCandidate["소관기관명"]),
    target:
      normalizeText(processedItem.target) ||
      normalizeText(newItemCandidate["지원대상"]),
    summary:
      normalizeText(processedItem.summary) ||
      normalizeText(newItemCandidate["서비스목적요약"]),
    link:
      normalizeText(processedItem.link) ||
      normalizeText(newItemCandidate["상세조회URL"]) ||
      "#",
  };

  // id 중복 방지
  const existingIds = new Set(existingItems.map((item) => String(item.id)));
  if (
    finalItem.id === undefined ||
    finalItem.id === null ||
    String(finalItem.id).trim() === "" ||
    existingIds.has(String(finalItem.id))
  ) {
    finalItem.id = Date.now();
  }

  // [4단계] 기존 데이터에 추가 후 저장
  if (isObjectFormat) {
    const updatedData = {
      ...parsedFile,
      lastUpdated: getNowKSTIso(),
      items: [...existingItems, finalItem],
    };
    fs.writeFileSync(
      DATA_FILE_PATH,
      `${JSON.stringify(updatedData, null, 2)}\n`,
      "utf-8",
    );
  } else {
    const updatedList = [...existingItems, finalItem];
    fs.writeFileSync(
      DATA_FILE_PATH,
      `${JSON.stringify(updatedList, null, 2)}\n`,
      "utf-8",
    );
  }

  console.log(`새 항목 1건을 추가했습니다: ${finalItem.name}`);
}

main().catch((error) => {
  console.error("공공데이터 수집 중 오류가 발생했습니다:", error.message);
  console.error("기존 public/data/local-info.json 파일은 그대로 유지됩니다.");
  process.exitCode = 1;
});
