const fs = require("node:fs");
const path = require("node:path");

const DATA_FILE_PATH = path.join(
  process.cwd(),
  "public",
  "data",
  "local-info.json",
);
const IS_DRY_RUN = process.argv.includes("--dry-run");

// 두 성남시 공식 교육·강좌 오픈API 명세(OAS) 주소
// 실행 시마다 가장 최신 연도 버전을 자동으로 선택합니다.
const SEONGNAM_EDU_SOURCES = [
  {
    key: "library",
    label: "성남시 도서관 강좌정보",
    namespace: "15037126/v1",
    defaultLink: "https://sugang.seongnam.go.kr",
  },
  {
    key: "agri",
    label: "성남시 농업기술센터 교육정보",
    namespace: "15093729/v1",
    defaultLink: "https://learning.seongnam.go.kr",
  },
];

function getTodayKST() {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function getNowKSTIso() {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return `${kst.toISOString().slice(0, 19)}+09:00`;
}

function buildServiceKeyParam(rawKey) {
  return rawKey.includes("%") ? rawKey : encodeURIComponent(rawKey);
}

function normalizeUrl(raw, fallback) {
  const s = String(raw ?? "").trim();
  if (!s) return fallback;
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) return `https://${s}`;
  return fallback;
}

function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? "").trim());
}

function parseAgeGroupsFromTarget(targetText) {
  const text = String(targetText ?? "");
  if (!text || /누구나|전연령|시민/.test(text)) {
    return ["70세이상", "65세이상", "60세이상", "59세이하"];
  }
  const hasSenior = /어르신|노인|65세|60세|70세|성인|중장년/.test(text);
  const hasYouth = /유아|초등|청소년|청년|어린이|학생|직장인|성인|가족|임산부/.test(text);
  const groups = [];
  if (hasSenior) groups.push("70세이상", "65세이상", "60세이상");
  if (hasYouth) groups.push("59세이하");
  return groups.length > 0
    ? [...new Set(groups)]
    : ["70세이상", "65세이상", "60세이상", "59세이하"];
}

// 명세서(OAS)에서 가장 최신 날짜가 붙은 데이터 경로를 자동 선택
async function getLatestEndpoint(namespace) {
  const docUrl = `https://infuser.odcloud.kr/oas/docs?namespace=${namespace}`;
  const res = await fetch(docUrl);
  if (!res.ok) {
    throw new Error(`OAS 명세 조회 실패 (${namespace}): HTTP ${res.status}`);
  }
  const spec = await res.json();
  const paths = Object.keys(spec.paths ?? {});
  if (paths.length === 0) {
    throw new Error(`API 경로가 없습니다 (${namespace})`);
  }
  // 가장 마지막 경로가 최신 스냅샷
  const latestPath = paths[paths.length - 1];
  const title = spec.paths[latestPath]?.get?.summary ?? namespace;
  return {
    url: `https://${spec.host || "api.odcloud.kr"}${spec.basePath || "/api"}${latestPath}`,
    title,
  };
}

function mapLibraryRow(row, today) {
  const name = String(row["강좌명"] ?? "").trim();
  const org = String(row["기관명"] ?? "").trim();
  if (!name) return null;

  const endDate =
    (isValidDate(row["강좌접수종료"]) && row["강좌접수종료"]) ||
    (isValidDate(row["강좌종료일"]) && row["강좌종료일"]) ||
    "";
  // 이미 지난 과거 강좌는 제외 (종료일 기준)
  if (!endDate || endDate < today) return null;

  const startDate =
    (isValidDate(row["강좌접수시작일"]) && row["강좌접수시작일"]) ||
    (isValidDate(row["강좌시작일"]) && row["강좌시작일"]) ||
    today;
  const fee = String(row["결제금액(원)"] ?? "").trim();
  const place = String(row["강좌장소"] ?? "").trim();
  const target = String(row["강좌대상"] ?? "성남시민").trim();
  const phone = String(row["기관전화번호"] ?? "").trim();

  return {
    id: `lib-${org}-${row["회차"] || name}`.replace(/\s+/g, "-").slice(0, 60),
    name,
    category: "교육",
    startDate,
    endDate,
    location: org ? `성남시 ${org}` : "성남시 공공도서관",
    contact: phone ? `${org || "도서관"} ${phone}` : "",
    target,
    note: [
      place ? `장소: ${place}` : "",
      fee ? `수강료: ${fee}` : "",
      isValidDate(row["강좌시작일"]) ? `교육일: ${row["강좌시작일"]}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    regionTag: "성남시민",
    ageGroups: parseAgeGroupsFromTarget(target),
    summary: `${org || "도서관"} ${fee ? `(${fee})` : ""} 강좌`,
    link: normalizeUrl(row["접수링크"], "https://sugang.seongnam.go.kr"),
  };
}

function mapAgriRow(row, today) {
  const name = String(row["교육과정"] ?? "").trim();
  if (!name) return null;

  const endDate =
    (isValidDate(row["접수종료일자"]) && row["접수종료일자"]) ||
    (isValidDate(row["교육종료일자"]) && row["교육종료일자"]) ||
    "";
  if (!endDate || endDate < today) return null;

  const startDate =
    (isValidDate(row["접수시작일자"]) && row["접수시작일자"]) ||
    (isValidDate(row["교육시작일자"]) && row["교육시작일자"]) ||
    today;
  const place = String(row["교육장소"] ?? "성남시농업기술센터").trim();
  const time = String(row["교육시간"] ?? "").trim();
  const schedule = String(row["교육일정"] ?? "").trim();

  return {
    id: `agri-${row["연도"] || "edu"}-${name}`.replace(/\s+/g, "-").slice(0, 60),
    name,
    category: "교육",
    startDate,
    endDate,
    location: `성남시농업기술센터 (${place})`,
    contact: "",
    target: "성남시민 및 관심 있는 분",
    note: [
      schedule ? `일정: ${schedule}` : "",
      time ? `시간: ${time}` : "",
      isValidDate(row["교육시작일자"]) ? `교육시작: ${row["교육시작일자"]}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    regionTag: "성남시민",
    ageGroups: ["70세이상", "65세이상", "60세이상", "59세이하"],
    summary: `${place} ${schedule || "교육"} 과정`,
    link: "https://learning.seongnam.go.kr",
  };
}

async function fetchSourceRows(apiKey, endpointUrl, perPage = 200) {
  const encodedKey = buildServiceKeyParam(apiKey);
  const url = `${endpointUrl}?page=1&perPage=${perPage}&returnType=JSON&serviceKey=${encodedKey}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`API 호출 실패: HTTP ${res.status}`);
  }
  const json = await res.json();
  return {
    totalCount: Number(json.totalCount ?? 0),
    rows: Array.isArray(json.data) ? json.data : [],
  };
}

async function main() {
  const apiKey = process.env.PUBLIC_DATA_API_KEY;
  if (!apiKey) {
    throw new Error("환경변수 PUBLIC_DATA_API_KEY가 설정되지 않았습니다.");
  }

  const today = getTodayKST();
  const rawFile = fs.readFileSync(DATA_FILE_PATH, "utf-8");
  const parsedFile = JSON.parse(rawFile);
  const existingItems = Array.isArray(parsedFile.items) ? parsedFile.items : [];
  const existingNames = new Set(existingItems.map((item) => String(item.name).trim()));

  const upcoming = [];

  for (const src of SEONGNAM_EDU_SOURCES) {
    const latest = await getLatestEndpoint(src.namespace);
    const { totalCount, rows } = await fetchSourceRows(apiKey, latest.url);
    const mapper = src.key === "library" ? mapLibraryRow : mapAgriRow;

    const matched = rows
      .map((row) => mapper(row, today))
      .filter(Boolean)
      .filter((item) => !existingNames.has(item.name));

    console.log(
      `[${src.label}] 최신 파일: ${latest.title} (전체 ${totalCount}건 / 오늘(${today}) 이후 유효 ${matched.length}건)`,
    );
    upcoming.push(...matched);
  }

  if (upcoming.length === 0) {
    console.log(
      "현재 진행 중이거나 예정된 신규 성남 교육·강좌 데이터가 없습니다. (두 API 모두 연 1회 갱신되는 연간 데이터라 최신 파일 공개 시 자동 수집됩니다.)",
    );
    return;
  }

  if (IS_DRY_RUN) {
    console.log(`[미리보기] 추가 가능한 유효 교육·강좌 ${upcoming.length}건:`);
    upcoming.slice(0, 10).forEach((item, idx) => {
      console.log(`${idx + 1}. ${item.name} (${item.startDate} ~ ${item.endDate}) — ${item.location}`);
    });
    return;
  }

  const toAdd = upcoming.slice(0, 5);
  const updated = {
    ...parsedFile,
    lastUpdated: getNowKSTIso(),
    items: [...existingItems, ...toAdd],
  };
  fs.writeFileSync(DATA_FILE_PATH, `${JSON.stringify(updated, null, 2)}\n`, "utf-8");
  console.log(`신규 성남 교육·강좌 ${toAdd.length}건을 local-info.json에 추가했습니다.`);
}

main().catch((err) => {
  console.error("성남 교육·강좌 수집 오류:", err.message);
  process.exitCode = 1;
});
