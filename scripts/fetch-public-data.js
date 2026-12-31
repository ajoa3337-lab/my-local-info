const fs = require("node:fs");
const path = require("node:path");

const PUBLIC_DATA_ENDPOINT = "https://api.odcloud.kr/api/gov24/v3/serviceList";
const PUBLIC_DETAIL_ENDPOINT =
  "https://api.odcloud.kr/api/gov24/v3/serviceDetail";
const GOV_DIRECT_DETAIL_PREFIX = "https://www.gov.kr/portal/rcvfvrSvc/dtlEx/";
const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
const DATA_FILE_PATH = path.join(
  process.cwd(),
  "public",
  "data",
  "local-info.json",
);
const FILTER_CONFIG_PATH = path.join(
  process.cwd(),
  "config",
  "data-filter.json",
);

const IS_DRY_RUN = process.argv.includes("--dry-run");
const COUNT_ARG = process.argv.find((arg) => arg.startsWith("--count="));
const OVERRIDE_COUNT = COUNT_ARG ? Number(COUNT_ARG.slice("--count=".length)) : null;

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
  return rawKey.includes("%") ? rawKey : encodeURIComponent(rawKey);
}

function loadFilterConfig() {
  const raw = fs.readFileSync(FILTER_CONFIG_PATH, "utf-8");
  return JSON.parse(raw);
}

function normalizeText(value) {
  return String(value ?? "").trim();
}

function getSearchableText(item) {
  return [
    item["서비스명"],
    item["서비스목적요약"],
    item["지원대상"],
    item["지원내용"],
    item["소관기관명"],
    item["선정기준"],
  ]
    .map((v) => String(v ?? ""))
    .join(" ");
}

function isExcluded(
  item,
  excludeKeywords,
  excludeOtherRegions,
  keepOnlyGyeonggiCities,
  includeSeoulCityWideOnly,
) {
  const orgName = normalizeText(item["소관기관명"]);

  // 경기도 내에서는 경기도청("경기도") + 지정된 시(성남)만 허용
  if (
    keepOnlyGyeonggiCities.length > 0 &&
    orgName.startsWith("경기도 ") &&
    !keepOnlyGyeonggiCities.some((city) => orgName.includes(city))
  ) {
    return true;
  }

  // 서울특별시: 본청(서울특별시) 전체 사업만 허용하고 개별 자치구(종로구 등)는 제외
  if (includeSeoulCityWideOnly && orgName.startsWith("서울특별시 ")) {
    return true;
  }

  if (
    excludeOtherRegions.some((region) => region && orgName.includes(region))
  ) {
    return true;
  }
  const text = getSearchableText(item);
  return excludeKeywords.some(
    (keyword) => keyword && text.includes(keyword),
  );
}

function scoreCandidate(item, queryIndex, priorityKeywords) {
  const text = `${item["서비스명"] ?? ""} ${item["서비스목적요약"] ?? ""} ${item["지원대상"] ?? ""} ${item["소관기관명"] ?? ""}`;
  let score = 0;

  // 앞쪽 우선순위 쿼리에 보너스
  score += Math.max(0, 20 - queryIndex * 3);

  // 최우선 키워드 매칭 가산점
  for (const keyword of priorityKeywords) {
    if (keyword && text.includes(keyword)) {
      score += 10;
    }
  }

  // 실제 조회수(인기도) 가산점 (로그 스케일로 과도한 쏠림 방지)
  const views = Number(item["조회수"] ?? 0);
  if (views > 0) {
    score += Math.min(20, Math.floor(Math.log10(views + 1) * 3));
  }

  // 전화문의 또는 공식 URL 보유 시 가산점
  if (normalizeText(item["전화문의"])) score += 3;
  if (normalizeText(item["상세조회URL"]).startsWith("http")) score += 3;

  return score;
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

function cleanPhoneContact(rawPhone) {
  const cleaned = normalizeText(rawPhone).replace(/\|\|/g, " · ");
  return cleaned;
}

async function fetchServiceDetail(apiKey, svcId) {
  const encodedKey = buildServiceKeyParam(apiKey);
  const idStr = String(svcId ?? "").trim().padStart(12, "0");
  const condKey = encodeURIComponent("[서비스ID::EQ]");
  const url = `${PUBLIC_DETAIL_ENDPOINT}?page=1&perPage=1&returnType=JSON&cond${condKey}=${encodeURIComponent(idStr)}&serviceKey=${encodedKey}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const row = Array.isArray(json.data) ? json.data[0] : null;
    if (!row) return null;
    const clean = (v) =>
      String(v ?? "")
        .replace(/\r\n/g, "\n")
        .replace(/\|\|/g, "\n")
        .trim();
    return {
      target: clean(row["지원대상"]),
      benefits: clean(row["지원내용"]),
      howToApply: clean(row["신청방법"]),
      documents: clean(row["구비서류"]),
      contacts: clean(row["문의처"]),
      criteria: clean(row["선정기준"]),
      officialUpdatedAt: clean(row["수정일시"]),
    };
  } catch {
    return null;
  }
}

async function fetchByQuery(apiKey, query, perPage) {
  const encodedKey = buildServiceKeyParam(apiKey);
  const matchMode = query.match === "EQ" ? "EQ" : "LIKE";
  const condKey = encodeURIComponent(`[${query.field}::${matchMode}]`);
  const condVal = encodeURIComponent(query.keyword);
  const url = `${PUBLIC_DATA_ENDPOINT}?page=1&perPage=${perPage}&returnType=JSON&cond${condKey}=${condVal}&serviceKey=${encodedKey}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `공공데이터포털 API 요청 실패 (${query.label}): HTTP ${response.status} ${response.statusText}`,
    );
  }

  const json = await response.json();
  return Array.isArray(json.data) ? json.data : [];
}

async function transformWithGemini(rawItem, geminiApiKey, today, label) {
  const compactSource = {
    서비스ID: rawItem["서비스ID"],
    서비스명: rawItem["서비스명"],
    서비스분야: rawItem["서비스분야"],
    서비스목적요약: rawItem["서비스목적요약"],
    지원대상: rawItem["지원대상"],
    선정기준: String(rawItem["선정기준"] ?? "").slice(0, 800),
    소관기관명: rawItem["소관기관명"],
    부서명: rawItem["부서명"],
    전화문의: rawItem["전화문의"],
    신청기한: rawItem["신청기한"],
    상세조회URL: rawItem["상세조회URL"],
    추출그룹: label,
  };

  const prompt = `아래 공공데이터 1건을 분석해서 홈페이지 3줄 카드에 쓸 JSON 객체로 변환해줘.

형식:
{
  "id": 숫자(서비스ID 그대로 또는 정수),
  "name": "서비스명 (간결하게)",
  "category": "행사" 또는 "혜택",
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD" 또는 "상시",
  "location": "소관기관명 (예: 경기도 성남시, 보건복지부)",
  "contact": "전화문의가 있으면 핵심 부서/전화번호, 없으면 빈 문자열",
  "target": "핵심 지원대상 (짧고 명확하게 40자 이내)",
  "note": "제외 대상·제한 기준·소득 조건 등 핵심 주의사항 1줄 (60자 이내, 없으면 빈 문자열)",
  "regionTag": "성남시민" | "경기도민" | "서울시민" | "전국민",
  "ageGroups": ["70세이상", "65세이상", "60세이상", "59세이하" 중 실제로 해당되는 것들만 배열로],
  "summary": "핵심 내용 한 줄 요약 (35자 이내)",
  "link": "상세조회URL (http/https만, 없으면 #)"
}

규칙:
- 행사/축제면 category는 "행사", 지원금/복지/의료/주거 서비스면 "혜택".
- startDate가 명확하지 않으면 "${today}", endDate가 명확하지 않으면 "상시".
- 성남/판교/분당 전용이면 regionTag는 "성남시민", 경기도 전체면 "경기도민", 서울특별시 전용이면 "서울시민", 전국이면 "전국민".
- 서울특별시 전용 사업이면 note 맨 앞에 "서울특별시민만 대상"을 반드시 넣어줘.
- ageGroups는 반드시 지원대상을 정확히 보고 판단 (예: 65세 이상 노인 전용이면 ["70세이상","65세이상"], 전연령 공통이거나 상한 연령이 없는 근로자·취약계층·가구 지원이면 4개 모두, 청년·아동·출산 전용이면 ["59세이하"]).
- 주어진 데이터에 없는 사실·전화번호·날짜는 절대 지어내지 마.
- 반드시 JSON 객체만 출력해.

데이터:
${JSON.stringify(compactSource, null, 2)}`;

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
  if (!IS_DRY_RUN && !geminiApiKey) {
    throw new Error("환경변수 GEMINI_API_KEY가 설정되지 않았습니다.");
  }

  const config = loadFilterConfig();
  const excludeKeywords = Array.isArray(config.excludeKeywords)
    ? config.excludeKeywords
    : [];
  const excludeOtherRegions = Array.isArray(config.excludeOtherRegions)
    ? config.excludeOtherRegions
    : [];
  const priorityKeywords = Array.isArray(config.priorityKeywords)
    ? config.priorityKeywords
    : [];
  const priorityQueries = Array.isArray(config.priorityQueries)
    ? config.priorityQueries
    : [];
  const keepOnlyGyeonggiCities = Array.isArray(config.keepOnlyGyeonggiCities)
    ? config.keepOnlyGyeonggiCities
    : [];
  const includeSeoulCityWideOnly = Boolean(config.includeSeoulCityWideOnly);
  const perPage = Number(config.perPage) || 50;
  const itemsPerRun =
    OVERRIDE_COUNT && OVERRIDE_COUNT > 0
      ? OVERRIDE_COUNT
      : Number(config.itemsPerRun) || 1;

  // 기존 local-info.json 읽기
  const rawFile = fs.readFileSync(DATA_FILE_PATH, "utf-8");
  const parsedFile = JSON.parse(rawFile);
  const isObjectFormat =
    !Array.isArray(parsedFile) && Array.isArray(parsedFile.items);
  const existingItems = isObjectFormat ? parsedFile.items : parsedFile;

  const existingNames = new Set(
    existingItems.map((item) => normalizeText(item.name)),
  );
  const existingIds = new Set(existingItems.map((item) => String(item.id)));

  // [1단계] 우선순위 쿼리별로 조회 → 제외 키워드 제거 → 점수 계산
  const candidateMap = new Map();

  for (let qi = 0; qi < priorityQueries.length; qi += 1) {
    const query = priorityQueries[qi];
    const items = await fetchByQuery(publicDataApiKey, query, perPage);

    for (const item of items) {
      const serviceName = normalizeText(item["서비스명"]);
      const serviceId = normalizeText(item["서비스ID"]);
      if (!serviceName || existingNames.has(serviceName)) continue;
      if (serviceId && existingIds.has(serviceId)) continue;
      if (
        isExcluded(
          item,
          excludeKeywords,
          excludeOtherRegions,
          keepOnlyGyeonggiCities,
          includeSeoulCityWideOnly,
        )
      ) {
        continue;
      }

      const score = scoreCandidate(item, qi, priorityKeywords);
      const prev = candidateMap.get(serviceName);
      if (!prev || score > prev.score) {
        candidateMap.set(serviceName, {
          item,
          score,
          label: query.label,
        });
      }
    }
  }

  const ranked = [...candidateMap.values()].sort((a, b) => b.score - a.score);

  if (ranked.length === 0) {
    console.log("새로운 데이터가 없습니다");
    return;
  }

  if (IS_DRY_RUN) {
    console.log(`[미리보기 모드] 필터 통과 후보 총 ${ranked.length}건 중 상위 10건:`);
    ranked.slice(0, 10).forEach((entry, idx) => {
      console.log(
        `${idx + 1}. [${entry.label} | ${entry.score}점] ${entry.item["서비스명"]} — ${entry.item["소관기관명"]} (${cleanPhoneContact(entry.item["전화문의"]) || "연락처 없음"})`,
      );
    });
    return;
  }

  // [2단계] 상위 N건(기본 1건)만 Gemini AI로 가공
  const today = getTodayDateString();
  const picked = ranked.slice(0, itemsPerRun);
  const addedItems = [];

  for (const entry of picked) {
    const rawItem = entry.item;
    const processed = await transformWithGemini(
      rawItem,
      geminiApiKey,
      today,
      entry.label,
    );

    const svcIdRaw = normalizeText(rawItem["서비스ID"]);
    const detail = svcIdRaw
      ? await fetchServiceDetail(publicDataApiKey, svcIdRaw)
      : null;

    // plus.gov.kr SPA 링크 대신 로그인 없이 상세가 바로 열리는 gov.kr 직통 링크 사용
    const directGovLink =
      svcIdRaw && /^\d+$/.test(svcIdRaw)
        ? `${GOV_DIRECT_DETAIL_PREFIX}${svcIdRaw.padStart(12, "0")}`
        : "";
    const rawLink =
      directGovLink || normalizeText(processed.link || rawItem["상세조회URL"]);
    const safeLink =
      rawLink.startsWith("http://") || rawLink.startsWith("https://")
        ? rawLink
        : "#";

    const validAgeGroups = Array.isArray(processed.ageGroups)
      ? processed.ageGroups.filter((a) =>
          ["70세이상", "65세이상", "60세이상", "59세이하"].includes(a),
        )
      : [];

    const rawOrgName = normalizeText(rawItem["소관기관명"]);
    const isSeoulItem =
      processed.regionTag === "서울시민" ||
      rawOrgName.includes("서울특별시");

    const validRegion = isSeoulItem
      ? "서울시민"
      : ["성남시민", "경기도민", "전국민"].includes(processed.regionTag)
        ? processed.regionTag
        : "전국민";

    const rawNote = normalizeText(processed.note);
    const finalNote =
      isSeoulItem && !rawNote.includes("서울특별시민만")
        ? rawNote
          ? `서울특별시민만 대상 · ${rawNote}`
          : "서울특별시민만 대상"
        : rawNote;

    const finalItem = {
      id:
        processed.id !== undefined &&
        processed.id !== null &&
        String(processed.id).trim() !== "" &&
        !existingIds.has(String(processed.id))
          ? processed.id
          : Number(rawItem["서비스ID"]) || Date.now(),
      name: normalizeText(processed.name || rawItem["서비스명"]),
      category: processed.category === "행사" ? "행사" : "혜택",
      startDate: normalizeText(processed.startDate) || today,
      endDate: normalizeText(processed.endDate) || "상시",
      location:
        normalizeText(processed.location) ||
        rawOrgName,
      contact:
        normalizeText(processed.contact) ||
        cleanPhoneContact(rawItem["전화문의"]),
      target:
        normalizeText(processed.target) || normalizeText(rawItem["지원대상"]),
      note: finalNote,
      regionTag: validRegion,
      ageGroups: validAgeGroups,
      summary:
        normalizeText(processed.summary) ||
        normalizeText(rawItem["서비스목적요약"]),
      ...(detail ? { detail } : {}),
      link: safeLink,
    };

    existingIds.add(String(finalItem.id));
    existingNames.add(finalItem.name);
    addedItems.push(finalItem);
  }

  // [3단계] 기존 데이터에 추가 후 저장 (실제 KST 시각 기록)
  if (isObjectFormat) {
    const updatedData = {
      ...parsedFile,
      lastUpdated: getNowKSTIso(),
      items: [...existingItems, ...addedItems],
    };
    fs.writeFileSync(
      DATA_FILE_PATH,
      `${JSON.stringify(updatedData, null, 2)}\n`,
      "utf-8",
    );
  } else {
    fs.writeFileSync(
      DATA_FILE_PATH,
      `${JSON.stringify([...existingItems, ...addedItems], null, 2)}\n`,
      "utf-8",
    );
  }

  addedItems.forEach((item) => {
    console.log(
      `새 항목 1건을 추가했습니다: ${item.name} [${item.regionTag} | ${item.contact || "연락처 없음"}]`,
    );
  });
}

main().catch((error) => {
  console.error("공공데이터 수집 중 오류가 발생했습니다:", error.message);
  console.error("기존 public/data/local-info.json 파일은 그대로 유지됩니다.");
  process.exitCode = 1;
});
