import type { CultureItem } from "@/data/culture-curation";

export type CultureWikiDetail = {
  title: string;
  extract: string;
  thumbnailUrl: string | null;
  pageUrl: string | null;
};

// 위키백과에서 가장 정확한 문서를 찾기 위한 대표 검색어 매핑
const WIKI_TITLE_OVERRIDES: Record<string, string> = {
  // 겨울
  "서시": "서시 (시)",
  "골드베르크 변주곡 아리아": "골드베르크 변주곡",
  "눈 속의 사냥꾼": "눈 속의 사냥꾼",
  "따뜻한 유자차": "유자차",
  "풀꽃": "나태주 (시인)",
  "사계 중 ‘겨울’ 2악장": "사계 (비발디)",
  "아르장퇴유의 눈": "클로드 모네",
  "메밀꽃 필 무렵": "메밀꽃 필 무렵",
  "생강 계피차": "생강차",
  "별 헤는 밤": "별 헤는 밤",
  "녹턴 Op.9 No.2": "야상곡 (쇼팽)",
  "별이 빛나는 밤": "별이 빛나는 밤",
  "설국": "설국 (소설)",
  "캐모마일 허브티": "캐모마일",
  "햇비": "윤동주",
  "짐노페디 1번": "짐노페디",
  "세한도": "세한도",
  "따뜻한 보리차": "보리차",
  "산유화": "산유화 (시)",
  "아베 마리아": "프란츠 슈베르트",
  "까치": "까치 (모네)",
  "소나기": "소나기 (소설)",
  "연한 드립 커피": "드립 커피",
  "너에게 묻는다": "안도현",
  "월광 소나타 1악장": "피아노 소나타 14번 (베토벤)",
  "밤의 카페 테라스": "밤의 카페 테라스",
  "따뜻한 대추차": "대추차",
  // 봄
  "봄": "윤동주",
  "사계 중 ‘봄’ 1악장": "사계 (비발디)",
  "아몬드 나무": "꽃피는 아몬드 나무",
  "햇녹차": "녹차",
  "진달래꽃": "진달래꽃 (시)",
  "봄의 소리 왈츠": "요한 슈트라우스 2세",
  "수련": "수련 (모네)",
  "봄봄": "봄·봄",
  "레몬 민트 워터": "레몬",
  "별": "박목월",
  "달빛(Clair de Lune)": "베르가마스크 모음곡",
  "아를의 랑글루아 다리": "빈센트 반 고흐",
  "국화차": "국화차",
  // 여름
  "청포도": "청포도 (시)",
  "사계 중 ‘여름’ 2악장": "사계 (비발디)",
  "양산을 쓴 여인": "양산을 쓴 여인",
  "그해 여름": "이청준",
  "아이스 매실차": "매실차",
  "나그네": "박목월",
  "물 위의 음악": "수상 음악",
  "인왕제색도": "인왕제색도",
  "오미자 에이드": "오미자차",
  "별 하나에": "별 헤는 밤",
  "G선상의 아리아": "G선상의 아리아",
  "론 강의 별이 빛나는 밤": "론 강의 별이 빛나는 밤",
  "따뜻한 페퍼민트티": "페퍼민트",
  // 가을
  "낙엽": "레미 드 구르몽",
  "사계 중 ‘가을’ 1악장": "사계 (비발디)",
  "만종": "만종",
  "인연": "피천득",
  "따뜻한 둥굴레차": "둥굴레차",
  "코스모스": "윤동주",
  "트로이메라이": "어린이의 정경",
  "이삭 줍는 여인들": "이삭 줍는 여인들",
  "소중한 것": "김훈 (소설가)",
  "홍차(얼그레이)": "얼 그레이",
  "국화 옆에서": "서정주",
  "첼로 모음곡 1번 프렐류드": "첼로 모음곡 (바흐)",
  "밀밭 위를 나는 까마귀": "까마귀가 있는 밀밭",
  "따뜻한 루이보스티": "루이보스",
};

const GENERIC_CREATORS = new Set([
  "로마 속담",
  "영국 속담",
  "동양 격언",
  "전래 설화집",
]);

export function getCultureEnjoyTip(item: CultureItem): string {
  switch (item.kind) {
    case "시":
      return "소리 내어 한 번 천천히 읽어 보시면 리듬과 온기가 훨씬 깊게 와 닿습니다.";
    case "음악":
      return "이어폰이나 조용한 스피커로 3분만 눈을 감고 첫 선율에 귀를 기울여 보세요.";
    case "미술":
      return "그림 속 가장 밝은 부분과 가장 어두운 부분을 번갈아 바라보며 색감을 느껴 보세요.";
    case "소설":
      return "처음부터 끝까지 읽으려 애쓰기보다, 가까운 도서관·서점에서 첫 장만 가볍게 펼쳐 보세요.";
    case "음료":
      return "너무 뜨겁지 않게(60~70°C) 천천히 마시며 향부터 즐겨 보시면 마음이 한결 편안해집니다.";
    case "명언":
      return "오늘 하루 마음속에 작은 메모처럼 한 번만 되뇌어 보시면 충분합니다.";
  }
}

export function getCultureExternalLinks(item: CultureItem): Array<{
  label: string;
  href: string;
  primary?: boolean;
}> {
  const cleanTitle = item.title.replace(/[“”‘’]/g, "").trim();
  const queryBase =
    item.kind === "명언"
      ? `${item.creator} ${cleanTitle}`
      : `${cleanTitle} ${item.creator}`;
  const naverSearch = `https://search.naver.com/search.naver?query=${encodeURIComponent(queryBase)}`;

  if (item.kind === "음악") {
    return [
      {
        label: "유튜브에서 감상하기 ↗",
        href: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${cleanTitle} ${item.creator}`)}`,
        primary: true,
      },
      { label: "네이버 검색 ↗", href: naverSearch },
    ];
  }
  if (item.kind === "미술") {
    return [
      {
        label: "작품 이미지 더 보기 ↗",
        href: `https://search.naver.com/search.naver?where=image&query=${encodeURIComponent(`${cleanTitle} ${item.creator}`)}`,
        primary: true,
      },
      { label: "네이버 검색 ↗", href: naverSearch },
    ];
  }
  return [{ label: "네이버에서 자세히 보기 ↗", href: naverSearch, primary: true }];
}

function getWikiQuery(item: CultureItem): string | null {
  if (WIKI_TITLE_OVERRIDES[item.title]) {
    // 같은 제목이 다른 분야(예: 소설 코스모스 vs 시 코스모스)일 수 있어 분기
    if (item.kind === "소설" && item.title === "코스모스") return "코스모스 (책)";
    return WIKI_TITLE_OVERRIDES[item.title];
  }
  if (item.kind === "명언") {
    if (GENERIC_CREATORS.has(item.creator)) return null;
    return item.creator;
  }
  return item.title.replace(/[“”‘’]/g, "").trim();
}

const wikiMemoryCache = new Map<string, CultureWikiDetail | null>();

// 한국어 위키백과 REST API (무료·키 없음·저작권 안전한 CC/퍼블릭 도메인 이미지와 요약)
export async function fetchCultureWikiDetail(
  item: CultureItem,
): Promise<CultureWikiDetail | null> {
  const cacheKey = `${item.kind}:${item.title}:${item.creator}`;
  if (wikiMemoryCache.has(cacheKey)) {
    return wikiMemoryCache.get(cacheKey) ?? null;
  }

  const query = getWikiQuery(item);
  if (!query) {
    wikiMemoryCache.set(cacheKey, null);
    return null;
  }

  try {
    const directRes = await fetch(
      `https://ko.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`,
    );
    if (directRes.ok) {
      const json = await directRes.json();
      if (json && json.type !== "disambiguation" && (json.extract || json.thumbnail?.source)) {
        const result: CultureWikiDetail = {
          title: String(json.title ?? query),
          extract: String(json.extract ?? ""),
          thumbnailUrl: json.thumbnail?.source ? String(json.thumbnail.source) : null,
          pageUrl: json.content_urls?.desktop?.page
            ? String(json.content_urls.desktop.page)
            : null,
        };
        wikiMemoryCache.set(cacheKey, result);
        return result;
      }
    }

    // 1차 직접 매칭이 없으면 한국어 위키백과 검색 폴백
    const fallbackQ =
      item.kind === "명언" ? item.creator : `${query} ${item.creator}`.trim();
    const searchRes = await fetch(
      `https://ko.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(fallbackQ)}&gsrlimit=1&prop=pageimages|extracts&exintro=1&explaintext=1&exchars=520&piprop=thumbnail&pithumbsize=640&format=json&origin=*`,
    );
    if (searchRes.ok) {
      const json = await searchRes.json();
      const pages = json?.query?.pages;
      const firstKey = pages ? Object.keys(pages)[0] : null;
      const p = firstKey ? pages[firstKey] : null;
      if (p && p.title) {
        const result: CultureWikiDetail = {
          title: String(p.title),
          extract: String(p.extract ?? ""),
          thumbnailUrl: p.thumbnail?.source ? String(p.thumbnail.source) : null,
          pageUrl: `https://ko.wikipedia.org/wiki/${encodeURIComponent(String(p.title))}`,
        };
        wikiMemoryCache.set(cacheKey, result);
        return result;
      }
    }
  } catch {
    // 네트워크 실패 시에도 기본 상세 안내와 외부 링크가 정상 동작
  }

  wikiMemoryCache.set(cacheKey, null);
  return null;
}
