import * as Astronomy from "astronomy-engine";

export type FortuneMode = "zodiac" | "animal" | "saju";

export type FiveElement = "목" | "화" | "토" | "금" | "수";

export type ZodiacInfo = {
  name: string;
  emoji: string;
  range: string;
  element: "불" | "흙" | "공기" | "물";
};

export type AnimalInfo = {
  name: string; // 예: "소"
  label: string; // 예: "소띠"
  emoji: string;
  yearBranch: string; // 예: "축"
  trait: string;
};

export type SajuPillar = {
  label: "년주" | "월주" | "일주" | "시주";
  ko: string; // 예: "신축"
  hanja: string; // 예: "辛丑"
  stem: string;
  branch: string;
  stemElement: FiveElement;
};

export type SajuProfile = {
  pillars: SajuPillar[]; // [년주, 월주, 일주, 시주(또는 없음)]
  hasTime: boolean;
  dayMaster: string; // 일간 예: "무"
  dayMasterElement: FiveElement;
  elementCounts: Record<FiveElement, number>;
  summaryCode: string; // 예: "신축년 · 무술월 · 무오일 · 을묘시"
};

export type FortuneCardItem = {
  score: number;
  message: string;
  href: string;
  linkLabel: string;
};

export type FortuneBundle = {
  mode: FortuneMode;
  badgeText: string;
  subText: string;
  health: FortuneCardItem;
  relation: FortuneCardItem;
  money: FortuneCardItem;
};

const STEMS_KO = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"] as const;
const STEMS_HJ = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
const STEM_ELEMENTS: FiveElement[] = ["목", "목", "화", "화", "토", "토", "금", "금", "수", "수"];

const BRANCHES_KO = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"] as const;
const BRANCHES_HJ = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
const BRANCH_ELEMENTS: FiveElement[] = [
  "수", "토", "목", "목", "토", "화", "화", "토", "금", "금", "토", "수",
];

const ANIMALS: AnimalInfo[] = [
  { name: "쥐", label: "쥐띠", emoji: "🐭", yearBranch: "자", trait: "기지와 적응력이 뛰어난" },
  { name: "소", label: "소띠", emoji: "🐮", yearBranch: "축", trait: "성실하고 뚝심 있는" },
  { name: "호랑이", label: "호랑이띠", emoji: "🐯", yearBranch: "인", trait: "당당하고 추진력 있는" },
  { name: "토끼", label: "토끼띠", emoji: "🐰", yearBranch: "묘", trait: "섬세하고 따뜻한" },
  { name: "용", label: "용띠", emoji: "🐲", yearBranch: "진", trait: "포용력과 기상이 큰" },
  { name: "뱀", label: "뱀띠", emoji: "🐍", yearBranch: "사", trait: "통찰과 집중력이 깊은" },
  { name: "말", label: "말띠", emoji: "🐴", yearBranch: "오", trait: "자유롭고 활력이 넘치는" },
  { name: "양", label: "양띠", emoji: "🐑", yearBranch: "미", trait: "온화하고 배려심이 깊은" },
  { name: "원숭이", label: "원숭이띠", emoji: "🐵", yearBranch: "신", trait: "재치와 응용력이 좋은" },
  { name: "닭", label: "닭띠", emoji: "🐔", yearBranch: "유", trait: "정확하고 부지런한" },
  { name: "개", label: "개띠", emoji: "🐶", yearBranch: "술", trait: "신뢰와 의리가 두터운" },
  { name: "돼지", label: "돼지띠", emoji: "🐷", yearBranch: "해", trait: "너그럽고 복이 따르는" },
];

export function getZodiacSign(month: number, day: number): ZodiacInfo {
  const md = month * 100 + day;
  if (md >= 120 && md <= 218) return { name: "물병자리", emoji: "♒", range: "1/20~2/18", element: "공기" };
  if (md >= 219 && md <= 320) return { name: "물고기자리", emoji: "♓", range: "2/19~3/20", element: "물" };
  if (md >= 321 && md <= 419) return { name: "양자리", emoji: "♈", range: "3/21~4/19", element: "불" };
  if (md >= 420 && md <= 520) return { name: "황소자리", emoji: "♉", range: "4/20~5/20", element: "흙" };
  if (md >= 521 && md <= 621) return { name: "쌍둥이자리", emoji: "♊", range: "5/21~6/21", element: "공기" };
  if (md >= 622 && md <= 722) return { name: "게자리", emoji: "♋", range: "6/22~7/22", element: "물" };
  if (md >= 723 && md <= 822) return { name: "사자자리", emoji: "♌", range: "7/23~8/22", element: "불" };
  if (md >= 823 && md <= 922) return { name: "처녀자리", emoji: "♍", range: "8/23~9/22", element: "흙" };
  if (md >= 923 && md <= 1022) return { name: "천칭자리", emoji: "♎", range: "9/23~10/22", element: "공기" };
  if (md >= 1023 && md <= 1122) return { name: "전갈자리", emoji: "♏", range: "10/23~11/22", element: "물" };
  if (md >= 1123 && md <= 1221) return { name: "사수자리", emoji: "♐", range: "11/23~12/21", element: "불" };
  return { name: "염소자리", emoji: "♑", range: "12/22~1/19", element: "흙" };
}

function makePillar(label: SajuPillar["label"], stemIdx: number, branchIdx: number): SajuPillar {
  const s = ((stemIdx % 10) + 10) % 10;
  const b = ((branchIdx % 12) + 12) % 12;
  return {
    label,
    ko: `${STEMS_KO[s]}${BRANCHES_KO[b]}`,
    hanja: `${STEMS_HJ[s]}${BRANCHES_HJ[b]}`,
    stem: STEMS_KO[s],
    branch: BRANCHES_KO[b],
    stemElement: STEM_ELEMENTS[s],
  };
}

// 태양 황경 기반 정확한 한국 절기 기준 사주팔자 계산
export function calculateSajuProfile(
  birthDateStr: string,
  birthTimeStr: string,
): { saju: SajuProfile; animal: AnimalInfo; sajuYear: number } | null {
  const clean = birthDateStr.trim().replace(/[.\/]/g, "-");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const [y, m, d] = clean.split("-").map(Number);
  if (!y || !m || !d) return null;

  const hasTime = /^\d{2}:\d{2}$/.test(birthTimeStr.trim());
  const safeTime = hasTime ? birthTimeStr.trim() : "12:00";
  const [hh, mm] = safeTime.split(":").map(Number);
  const dt = new Date(`${clean}T${safeTime}:00+09:00`);
  if (Number.isNaN(dt.getTime())) return null;

  // 태양 황경 (입춘 = 315°)
  const elon = ((Astronomy.SunPosition(dt).elon % 360) + 360) % 360;

  // 년주: 1~2월 중 입춘(315°) 이전이면 전년도 띠/간지
  let sajuYear = y;
  if (m === 1 || (m === 2 && (elon >= 270 && elon < 315))) {
    sajuYear = y - 1;
  }
  const yearSexagenary = ((sajuYear - 4) % 60 + 60) % 60;
  const yearStemIdx = yearSexagenary % 10;
  const yearBranchIdx = yearSexagenary % 12;
  const yearPillar = makePillar("년주", yearStemIdx, yearBranchIdx);
  const animal = ANIMALS[yearBranchIdx];

  // 월주: 입춘(315°)부터 30° 간격 12절월 (인월=0 ... 축월=11)
  const monthOffsetFromIpchun = Math.floor(((elon - 315 + 360) % 360) / 30);
  const monthBranchIdx = (monthOffsetFromIpchun + 2) % 12;
  // 오호둔(五虎遁): 갑/기년 병인, 을/경년 무인, 병/신년 경인, 정/임년 임인, 무/계년 갑인
  const firstMonthStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10;
  const monthStemIdx = (firstMonthStemIdx + monthOffsetFromIpchun) % 10;
  const monthPillar = makePillar("월주", monthStemIdx, monthBranchIdx);

  // 일주: 2000-01-01 = 무오(戊午, index 54) 기준 정확한 일수 오프셋
  const refUtc = Date.UTC(2000, 0, 1);
  const curUtc = Date.UTC(y, m - 1, d);
  const dayDiff = Math.round((curUtc - refUtc) / 86400000);
  const daySexagenary = ((54 + dayDiff) % 60 + 60) % 60;
  const dayStemIdx = daySexagenary % 10;
  const dayBranchIdx = daySexagenary % 12;
  const dayPillar = makePillar("일주", dayStemIdx, dayBranchIdx);

  const pillars: SajuPillar[] = [yearPillar, monthPillar, dayPillar];

  // 시주: 한국 표준시 기준 전통 12시진 (23~00시 자시, 01~02시 축시, ... 05~06시 묘시)
  if (hasTime) {
    const totalMin = hh * 60 + mm;
    const hourBranchIdx =
      totalMin >= 23 * 60 || totalMin < 60
        ? 0
        : Math.floor((totalMin - 60) / 120) + 1;
    // 오서둔(五鼠遁): 갑/기일 갑자, 을/경일 병자, 병/신일 무자, 정/임일 경자, 무/계일 임자
    const firstHourStemIdx = ((dayStemIdx % 5) * 2) % 10;
    const hourStemIdx = (firstHourStemIdx + hourBranchIdx) % 10;
    pillars.push(makePillar("시주", hourStemIdx, hourBranchIdx));
  }

  const elementCounts: Record<FiveElement, number> = {
    목: 0,
    화: 0,
    토: 0,
    금: 0,
    수: 0,
  };
  for (const p of pillars) {
    elementCounts[STEM_ELEMENTS[STEMS_KO.indexOf(p.stem as (typeof STEMS_KO)[number])]] += 1;
    elementCounts[BRANCH_ELEMENTS[BRANCHES_KO.indexOf(p.branch as (typeof BRANCHES_KO)[number])]] += 1;
  }

  const summaryCode = pillars
    .map((p) => `${p.ko}${p.label.slice(0, 1)}`)
    .join(" · ");

  return {
    saju: {
      pillars,
      hasTime,
      dayMaster: dayPillar.stem,
      dayMasterElement: dayPillar.stemElement,
      elementCounts,
      summaryCode,
    },
    animal,
    sajuYear,
  };
}

function seededPick<T>(seed: number, list: T[]): T {
  return list[Math.abs(seed) % list.length];
}

// 모드별(별자리 / 띠 / 사주팔자) 건강 · 관계 · 금전운 요약 + 실제 무료운세 바로가기 링크 생성
export function buildFortuneBundle(
  mode: FortuneMode,
  birthDateStr: string,
  birthTimeStr: string,
  todayStr: string,
): FortuneBundle | null {
  const clean = birthDateStr.trim().replace(/[.\/]/g, "-");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const [, bm, bd] = clean.split("-").map(Number);
  const zodiac = getZodiacSign(bm, bd);
  const sajuRes = calculateSajuProfile(clean, birthTimeStr);
  if (!sajuRes) return null;

  const { saju, animal, sajuYear } = sajuRes;
  const daySeed =
    Number(clean.replaceAll("-", "")) +
    Number(todayStr.replaceAll("-", "")) * 7 +
    (mode === "zodiac" ? 11 : mode === "animal" ? 23 : 37);

  if (mode === "zodiac") {
    const qBase = `오늘의 별자리 운세 ${zodiac.name}`;
    const healthByEl: Record<ZodiacInfo["element"], string[]> = {
      불: [
        `${zodiac.name}(불 원소) 특유의 열정이 넘치는 날, 틈틈이 수분 보충과 휴식으로 과열을 막아 주세요.`,
        `가벼운 유산소 산책이 에너지를 맑게 정리해 주는 날입니다. 목·어깨 긴장을 풀어 보세요.`,
      ],
      흙: [
        `${zodiac.name}(흙 원소)에게 안정적인 리듬이 유리한 날, 규칙적인 식사와 따뜻한 차가 잘 맞습니다.`,
        `소화기와 컨디션을 편안히 돌보면 오후까지 든든한 체력이 이어집니다.`,
      ],
      공기: [
        `${zodiac.name}(공기 원소)는 생각이 많아지기 쉬운 날, 깊은 호흡과 눈 휴식이 큰 도움이 됩니다.`,
        `창문을 잠시 열어 환기하고 가벼운 스트레칭으로 머리를 맑게 비워 보세요.`,
      ],
      물: [
        `${zodiac.name}(물 원소)는 감성이 섬세한 날, 몸을 따뜻하게 유지하고 충분한 수면을 챙겨 주세요.`,
        `조용한 음악과 미지근한 물 한 잔이 하루 컨디션을 부드럽게 회복시켜 줍니다.`,
      ],
    };
    const relMsgs = [
      `${zodiac.name}에 어울리는 솔직하고 가벼운 안부 인사가 오늘 좋은 공감을 끌어냅니다.`,
      `상대의 이야기에 한 박자 여유 있게 고개를 끄덕여 주면 관계가 한결 부드러워집니다.`,
      `오랜 지인에게 짧은 메시지를 건네기 알맞은 날입니다.`,
    ];
    const moneyMsgs = [
      `충동적인 선택보다 꼭 필요한 지출 목록을 먼저 점검하면 만족감이 큽니다.`,
      `${zodiac.name} 기준으로 작은 생활 혜택·포인트 정리하기에 알찬 흐름입니다.`,
      `장기적으로 오래 쓸 가치 있는 것에 마음을 두면 후회 없는 하루가 됩니다.`,
    ];

    return {
      mode,
      badgeText: `${zodiac.emoji} ${zodiac.name}`,
      subText: zodiac.range,
      health: {
        score: 72 + (Math.abs(daySeed * 3) % 26),
        message: seededPick(daySeed + 1, healthByEl[zodiac.element]),
        href: `https://search.naver.com/search.naver?query=${encodeURIComponent(qBase)}`,
        linkLabel: `네이버 ${zodiac.name} 운세 ↗`,
      },
      relation: {
        score: 73 + (Math.abs(daySeed * 5) % 25),
        message: seededPick(daySeed + 2, relMsgs),
        href: `https://search.naver.com/search.naver?query=${encodeURIComponent(`${qBase} 애정운`)}`,
        linkLabel: `네이버 ${zodiac.name} 관계운 ↗`,
      },
      money: {
        score: 70 + (Math.abs(daySeed * 7) % 27),
        message: seededPick(daySeed + 3, moneyMsgs),
        href: `https://search.naver.com/search.naver?query=${encodeURIComponent(`${qBase} 금전운`)}`,
        linkLabel: `네이버 ${zodiac.name} 금전운 ↗`,
      },
    };
  }

  if (mode === "animal") {
    const qBase = `오늘의 띠별 운세 ${sajuYear}년생 ${animal.label}`;
    const healthMsgs = [
      `${animal.trait} ${animal.label}, 오늘은 무리하지 않고 천천히 몸을 데워 주면 좋은 흐름입니다.`,
      `식후 15분 햇볕 산책과 따뜻한 차 한 잔이 ${sajuYear}년생 ${animal.label} 컨디션에 잘 맞습니다.`,
      `허리·관절·목 보온에 신경 쓰시면 하루 종일 가뿐하게 움직이실 수 있습니다.`,
    ];
    const relMsgs = [
      `${animal.label} 특유의 장점이 돋보이는 날, 먼저 웃으며 건넨 인사가 좋은 인연으로 이어집니다.`,
      `가족이나 가까운 지인의 작은 이야기에 귀 기울이면 신뢰가 더 깊어지는 날입니다.`,
      `서두른 말보다 차분하고 따뜻한 한마디가 오해를 줄이고 복을 부릅니다.`,
    ];
    const moneyMsgs = [
      `큰 투자보다는 현재의 지출 흐름을 가지런히 정리할수록 안정감이 커지는 날입니다.`,
      `놓치기 쉬운 생활 절약이나 환급·혜택 정보를 가볍게 챙겨 보기 좋습니다.`,
      `${sajuYear}년생 ${animal.label}은 오늘은 지키는 지혜가 쌓이는 날, 알뜰한 선택이 유리합니다.`,
    ];

    return {
      mode,
      badgeText: `${animal.emoji} ${animal.label}`,
      subText: `${sajuYear}년생`,
      health: {
        score: 72 + (Math.abs(daySeed * 3) % 26),
        message: seededPick(daySeed + 1, healthMsgs),
        href: `https://search.naver.com/search.naver?query=${encodeURIComponent(qBase)}`,
        linkLabel: `네이버 ${animal.label} 운세 ↗`,
      },
      relation: {
        score: 74 + (Math.abs(daySeed * 5) % 24),
        message: seededPick(daySeed + 2, relMsgs),
        href: `https://search.naver.com/search.naver?query=${encodeURIComponent(`오늘의 ${animal.label} 대인운`)}`,
        linkLabel: `네이버 ${animal.label} 대인운 ↗`,
      },
      money: {
        score: 70 + (Math.abs(daySeed * 7) % 27),
        message: seededPick(daySeed + 3, moneyMsgs),
        href: `https://search.naver.com/search.naver?query=${encodeURIComponent(`${qBase} 재물운`)}`,
        linkLabel: `네이버 ${animal.label} 재물운 ↗`,
      },
    };
  }

  // mode === "saju"
  const elTip: Record<FiveElement, { health: string; rel: string; money: string }> = {
    목: {
      health: `일간 ‘${saju.dayMaster}(목)’ 기운은 간·눈·어깨 유연성과 관련이 깊습니다. 가벼운 기지개와 눈 휴식을 챙기세요.`,
      rel: `성장하려는 목(木) 기운이 부드러운 날, 상대의 새 시도를 응원해 주면 좋은 인연이 모입니다.`,
      money: `씨앗을 심듯 차분히 공부하고 준비하는 흐름이 향후 재물 기반에 힘이 됩니다.`,
    },
    화: {
      health: `일간 ‘${saju.dayMaster}(화)’ 기운은 심장·혈액순환·수면 리듬이 핵심입니다. 오후 늦은 카페인을 줄여 보세요.`,
      rel: `밝고 따뜻한 화(火) 기운 덕분에 짧은 안부도 상대에게 큰 온기로 전해지는 날입니다.`,
      money: `분위기에 휩쓸린 지출만 살짝 조심하면 알차고 기분 좋은 소비 흐름을 지킬 수 있습니다.`,
    },
    토: {
      health: `일간 ‘${saju.dayMaster}(토)’ 기운은 소화기와 생활 리듬을 편안히 유지할 때 가장 빛납니다. 따뜻한 식사가 좋습니다.`,
      rel: `중심을 잘 잡는 토(土) 기운이 돋보이는 날, 주변의 조용한 버팀목이 되어 신뢰를 얻습니다.`,
      money: `기본을 단단히 지키고 꼭 필요한 곳에 쓰는 안정적인 자금 관리가 복을 부릅니다.`,
    },
    금: {
      health: `일간 ‘${saju.dayMaster}(금)’ 기운은 호흡기·피부 보습과 관련이 깊습니다. 미지근한 물과 실내 습도를 챙겨 주세요.`,
      rel: `분명한 기준이 장점이지만 오늘은 한 번 더 부드럽게 표현하면 관계가 훨씬 원만해집니다.`,
      money: `불필요한 지출을 과감히 정리하고 실속을 챙길수록 재물 흐름이 맑아집니다.`,
    },
    수: {
      health: `일간 ‘${saju.dayMaster}(수)’ 기운은 하체 보온과 깊은 휴식이 중요합니다. 발목을 따뜻하게 하고 일찍 쉬어 보세요.`,
      rel: `물처럼 유연한 수(水) 기운이 살아나는 날, 경청하는 태도가 뜻밖의 귀인을 불러옵니다.`,
      money: `흐름을 성급히 거스르기보다 정보부터 꼼꼼히 살피면 안정적인 이익으로 이어집니다.`,
    },
  };

  const elStr = `목${saju.elementCounts.목}·화${saju.elementCounts.화}·토${saju.elementCounts.토}·금${saju.elementCounts.금}·수${saju.elementCounts.수}`;
  const tip = elTip[saju.dayMasterElement];

  return {
    mode,
    badgeText: saju.hasTime ? `사주 4주 (${saju.dayMaster}${saju.dayMasterElement})` : `사주 3주 (${saju.dayMaster}${saju.dayMasterElement})`,
    subText: `${saju.summaryCode} (${elStr})`,
    health: {
      score: 71 + (Math.abs(daySeed * 3) % 27),
      message: tip.health,
      href: `https://search.naver.com/search.naver?query=${encodeURIComponent(`${sajuYear}년생 ${animal.label} 무료 사주 건강운`)}`,
      linkLabel: "네이버 사주 건강운 ↗",
    },
    relation: {
      score: 73 + (Math.abs(daySeed * 5) % 25),
      message: tip.rel,
      href: `https://search.naver.com/search.naver?query=${encodeURIComponent(`${sajuYear}년생 ${animal.label} 무료 사주 대인운`)}`,
      linkLabel: "네이버 사주 대인운 ↗",
    },
    money: {
      score: 70 + (Math.abs(daySeed * 7) % 28),
      message: tip.money,
      href: `https://search.naver.com/search.naver?query=${encodeURIComponent(`${sajuYear}년생 ${animal.label} 무료 사주 재물운`)}`,
      linkLabel: "네이버 사주 재물운 ↗",
    },
  };
}
