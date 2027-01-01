import * as Astronomy from "astronomy-engine";
import {
  CULTURE_SETS,
  type DayCultureSet,
  type SeasonKey,
} from "@/data/culture-curation";
import {
  SEASONAL_BY_SOLAR_TERM,
  type SeasonalNature,
} from "@/data/seasonal-nature";

export type GeoLocation = {
  label: string;
  lat: number;
  lon: number;
};

export const DEFAULT_LOCATION: GeoLocation = {
  label: "경기도 성남시 야탑동",
  lat: 37.4114,
  lon: 127.1297,
};

// 한국 주요 지역 빠른 좌표 사전 (한글 지역명 즉시 정확 매칭)
export const KOREA_PRESETS: Record<string, GeoLocation> = {
  야탑: DEFAULT_LOCATION,
  야탑동: DEFAULT_LOCATION,
  성남: { label: "경기도 성남시", lat: 37.4201, lon: 127.1267 },
  성남시: { label: "경기도 성남시", lat: 37.4201, lon: 127.1267 },
  분당: { label: "경기도 성남시 분당구", lat: 37.3827, lon: 127.1189 },
  판교: { label: "경기도 성남시 판교", lat: 37.3948, lon: 127.1112 },
  서울: { label: "서울특별시", lat: 37.5665, lon: 126.978 },
  강남: { label: "서울특별시 강남구", lat: 37.5172, lon: 127.0473 },
  종로: { label: "서울특별시 종로구", lat: 37.573, lon: 126.9794 },
  수원: { label: "경기도 수원시", lat: 37.2636, lon: 127.0286 },
  용인: { label: "경기도 용인시", lat: 37.2411, lon: 127.1776 },
  인천: { label: "인천광역시", lat: 37.4563, lon: 126.7052 },
  강릉: { label: "강원특별자치도 강릉시", lat: 37.7519, lon: 128.8761 },
  속초: { label: "강원특별자치도 속초시", lat: 38.207, lon: 128.5918 },
  춘천: { label: "강원특별자치도 춘천시", lat: 37.8813, lon: 127.7298 },
  대전: { label: "대전광역시", lat: 36.3504, lon: 127.3845 },
  세종: { label: "세종특별자치시", lat: 36.4801, lon: 127.289 },
  청주: { label: "충청북도 청주시", lat: 36.6424, lon: 127.489 },
  전주: { label: "전북특별자치도 전주시", lat: 35.8242, lon: 127.148 },
  광주: { label: "광주광역시", lat: 35.1595, lon: 126.8526 },
  여수: { label: "전라남도 여수시", lat: 34.7604, lon: 127.6622 },
  대구: { label: "대구광역시", lat: 35.8714, lon: 128.6014 },
  경주: { label: "경상북도 경주시", lat: 35.8562, lon: 129.2247 },
  울산: { label: "울산광역시", lat: 35.5384, lon: 129.3114 },
  부산: { label: "부산광역시", lat: 35.1796, lon: 129.0756 },
  제주: { label: "제주특별자치도 제주시", lat: 33.4996, lon: 126.5312 },
  서귀포: { label: "제주특별자치도 서귀포시", lat: 33.2541, lon: 126.5601 },
};

// 태양 황경 15° 간격 24절기 (0° = 춘분)
const SOLAR_TERMS_BY_INDEX = [
  "춘분", "청명", "곡우", "입하", "소만", "망종",
  "하지", "소서", "대서", "입추", "처서", "백로",
  "추분", "한로", "상강", "입동", "소설", "대설",
  "동지", "소한", "대한", "입춘", "우수", "경칩",
] as const;

export type SkyBody = {
  name: string;
  type: "달" | "행성" | "별";
  direction: "동" | "서" | "남" | "북";
  exactDir: string;
  altitude: number;
  azimuth: number;
  magnitude: number;
  feature: string;
};

export type SkyReport = {
  sunEarthKm: number;
  sunEarthAU: number;
  sunLightTimeText: string;
  sunDistanceNote: string;
  moonPhaseName: string;
  moonIllumination: number;
  moonDistanceKm: number;
  moonLightTimeText: string;
  moonAvgPercent: number;
  moonDistanceNote: string;
  moonAltitude: number;
  moonDirection: string;
  visibleCount: number;
  byDirection: Record<"동" | "서" | "남" | "북", SkyBody[]>;
  solarTerm: string;
  sunLongitudeDeg: number;
  nextSolarTerm: string;
  daysToNextTerm: number;
  dayLengthToday: string;
  dayLengthWinterSolstice: string;
  dayLengthSummerSolstice: string;
  seasonKey: SeasonKey;
  isSouthernHemisphere: boolean;
  seasonalNature: SeasonalNature;
};

// 맨눈 식별 가능한 대표 1등성(J2000 적경[시간], 적위[도], 실시등급)
const BRIGHT_STARS: Array<{
  name: string;
  raHours: number;
  decDeg: number;
  mag: number;
  feature: string;
}> = [
  { name: "시리우스", raHours: 6.7525, decDeg: -16.7161, mag: -1.46, feature: "밤하늘에서 가장 밝은 청백색 별(큰개자리)" },
  { name: "카노푸스", raHours: 6.3992, decDeg: -52.6957, mag: -0.74, feature: "남쪽 지평선 낮게 뜨는 귀한 1등성" },
  { name: "아크투루스", raHours: 14.261, decDeg: 19.1824, mag: -0.05, feature: "따뜻한 주황빛 봄의 대길잡이 별(목동자리)" },
  { name: "베가(직녀성)", raHours: 18.6156, decDeg: 38.7837, mag: 0.03, feature: "맑고 푸른빛의 여름 대삼각형 별(거문고자리)" },
  { name: "카펠라", raHours: 5.2782, decDeg: 45.998, mag: 0.08, feature: "겨울 머리 위에서 빛나는 황금빛 별(마차부자리)" },
  { name: "리겔", raHours: 5.2423, decDeg: -8.2016, mag: 0.13, feature: "오리온자리 발밑의 청백색 초거성" },
  { name: "프로키온", raHours: 7.655, decDeg: 5.225, mag: 0.34, feature: "겨울 대삼각형을 이루는 밝은 별(작은개자리)" },
  { name: "베텔게우스", raHours: 5.9195, decDeg: 7.4071, mag: 0.42, feature: "오리온자리 어깨의 붉은빛 초거성" },
  { name: "알타이르(견우성)", raHours: 19.8464, decDeg: 8.8683, mag: 0.76, feature: "독수리자리의 선명한 흰색 별" },
  { name: "알데바란", raHours: 4.5987, decDeg: 16.5093, mag: 0.86, feature: "황소자리 눈처럼 빛나는 주황색 별" },
  { name: "스피카", raHours: 13.4199, decDeg: -11.1613, mag: 0.97, feature: "처녀자리의 맑은 청백색 별" },
  { name: "안타레스", raHours: 16.4901, decDeg: -26.432, mag: 1.09, feature: "전갈자리 심장의 짙은 붉은 별" },
  { name: "폴룩스", raHours: 7.7553, decDeg: 28.0262, mag: 1.14, feature: "쌍둥이자리에서 더 밝은 주황빛 별" },
  { name: "포말하우트", raHours: 22.9608, decDeg: -29.6222, mag: 1.16, feature: "가을 남쪽 하늘의 외로운 1등성" },
  { name: "데네브", raHours: 20.6905, decDeg: 45.2803, mag: 1.25, feature: "백조자리 꼬리의 멀고 찬란한 별" },
  { name: "레굴루스", raHours: 10.1395, decDeg: 11.9672, mag: 1.35, feature: "사자자리 심장을 이루는 푸른 별" },
  { name: "북극성", raHours: 2.5303, decDeg: 89.2641, mag: 1.98, feature: "항상 북쪽 방향의 길잡이가 되어 주는 별" },
];

const PLANETS: Array<{ body: Astronomy.Body; name: string; feature: string }> = [
  { body: Astronomy.Body.Venus, name: "금성(샛별)", feature: "해 뜨기 전·진 후 가장 눈부신 행성" },
  { body: Astronomy.Body.Jupiter, name: "목성", feature: "크고 또렷한 크림빛 거대 행성" },
  { body: Astronomy.Body.Mars, name: "화성", feature: "붉은빛이 은은히 감도는 이웃 행성" },
  { body: Astronomy.Body.Saturn, name: "토성", feature: "차분한 황백색의 고리 행성" },
];

function azimuthToCardinal4(az: number): "동" | "서" | "남" | "북" {
  const a = ((az % 360) + 360) % 360;
  if (a >= 45 && a < 135) return "동";
  if (a >= 135 && a < 225) return "남";
  if (a >= 225 && a < 315) return "서";
  return "북";
}

function azimuthToExact8(az: number): string {
  const dirs = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
  const idx = Math.round((((az % 360) + 360) % 360) / 45) % 8;
  return `${dirs[idx]}쪽`;
}

function getMoonPhaseLabel(angle: number): string {
  const a = ((angle % 360) + 360) % 360;
  if (a < 15 || a >= 345) return "삭(그믐 · 보이지 않음)";
  if (a < 75) return "초승달";
  if (a < 105) return "상현달";
  if (a < 165) return "상현망간(차오르는 달)";
  if (a < 195) return "보름달";
  if (a < 255) return "하현망간(기울어가는 달)";
  if (a < 285) return "하현달";
  return "그믐달";
}

function flipSeasonForSouth(season: SeasonKey): SeasonKey {
  if (season === "spring") return "autumn";
  if (season === "autumn") return "spring";
  if (season === "summer") return "winter";
  return "summer";
}

function seasonFromSolarTerm(term: string): SeasonKey {
  if (["입춘", "우수", "경칩", "춘분", "청명", "곡우"].includes(term)) return "spring";
  if (["입하", "소만", "망종", "하지", "소서", "대서"].includes(term)) return "summer";
  if (["입추", "처서", "백로", "추분", "한로", "상강"].includes(term)) return "autumn";
  return "winter";
}

function formatDayMinutes(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}시간 ${m}분`;
}

// 특정 날짜·관측지 기준 실제 낮의 길이(일출~일몰) 천문 계산
function calcDayLengthText(date: Date, observer: Astronomy.Observer): string {
  const lonOffsetMs = (observer.longitude / 15) * 3600 * 1000;
  const localDt = new Date(date.getTime() + lonOffsetMs);
  const noonUtc = new Date(
    Date.UTC(localDt.getUTCFullYear(), localDt.getUTCMonth(), localDt.getUTCDate(), 12) -
      lonOffsetMs,
  );
  const startForRise = new Date(noonUtc.getTime() - 14 * 3600 * 1000);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, startForRise, 1.5);
  if (!rise) {
    const sunEq = Astronomy.Equator(Astronomy.Body.Sun, noonUtc, observer, true, true);
    const sunHz = Astronomy.Horizon(noonUtc, observer, sunEq.ra, sunEq.dec, "normal");
    return sunHz.altitude > 0 ? "24시간(백야)" : "0시간(극야)";
  }
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise.date, 1.5);
  if (!set) return "24시간(백야)";
  const mins = Math.max(0, Math.round((set.date.getTime() - rise.date.getTime()) / 60000));
  return formatDayMinutes(mins);
}

export function getKstDateString(date: Date = new Date()): string {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

export function buildKstDate(dateStr: string, timeStr: string): Date {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : getKstDateString();
  const safeTime = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : "05:00";
  return new Date(`${safeDate}T${safeTime}:00+09:00`);
}

// 천문 계산: 해~지구 거리, 24절기, 달, 동서남북 별·행성 (100% 실제 수학 계산!)
export function computeSkyReport(date: Date, location: GeoLocation): SkyReport {
  const observer = new Astronomy.Observer(location.lat, location.lon, 50);

  // 해 ~ 지구 거리 (지구 중심 기준) 및 광속 소요 시간
  const sunIllum = Astronomy.Illumination(Astronomy.Body.Sun, date);
  const sunEarthAU = sunIllum.geo_dist;
  const sunEarthKm = Math.round(sunEarthAU * 149597870.7);
  const sunLightTotalSec = Math.round(sunEarthKm / 299792.458);
  const sunLightMin = Math.floor(sunLightTotalSec / 60);
  const sunLightSec = sunLightTotalSec % 60;
  const sunLightTimeText =
    sunLightSec === 0 ? `${sunLightMin}분` : `${sunLightMin}분 ${sunLightSec}초`;
  const sunDistanceNote =
    sunEarthAU < 0.99
      ? "1년 중 가장 가까운 시기"
      : sunEarthAU > 1.01
        ? "1년 중 가장 먼 시기"
        : "1년 평균 거리 부근";

  // 정확한 24절기 (태양 황경 15도 단위)
  const sunPos = Astronomy.SunPosition(date);
  const elon = ((sunPos.elon % 360) + 360) % 360;
  const sunLongitudeDeg = Number(elon.toFixed(1));
  const termIdx = Math.floor(elon / 15) % 24;
  const nextIdx = (termIdx + 1) % 24;
  const solarTerm = SOLAR_TERMS_BY_INDEX[termIdx];
  const nextSolarTerm = SOLAR_TERMS_BY_INDEX[nextIdx];
  const degRemaining = (termIdx + 1) * 15 - elon;
  const daysToNextTerm = Math.max(0, Math.round(degRemaining / 0.9856));
  const isSouthernHemisphere = location.lat < 0;
  const rawSeasonKey = seasonFromSolarTerm(solarTerm);
  const seasonKey = isSouthernHemisphere ? flipSeasonForSouth(rawSeasonKey) : rawSeasonKey;
  const seasonalNature = SEASONAL_BY_SOLAR_TERM[solarTerm];

  // 실제 낮의 길이 계산 (오늘 · 해당 연도 현지 동지 · 현지 하지)
  const localYear = new Date(date.getTime() + (location.lon / 15) * 3600 * 1000).getUTCFullYear();
  const seasons = Astronomy.Seasons(localYear);
  const winterSolsticeDate = isSouthernHemisphere
    ? seasons.jun_solstice.date
    : seasons.dec_solstice.date;
  const summerSolsticeDate = isSouthernHemisphere
    ? seasons.dec_solstice.date
    : seasons.jun_solstice.date;
  const dayLengthToday = calcDayLengthText(date, observer);
  const dayLengthWinterSolstice = calcDayLengthText(winterSolsticeDate, observer);
  const dayLengthSummerSolstice = calcDayLengthText(summerSolsticeDate, observer);

  // 달 정보
  const moonAngle = Astronomy.MoonPhase(date);
  const moonIllum = Astronomy.Illumination(Astronomy.Body.Moon, date);
  const moonEq = Astronomy.Equator(Astronomy.Body.Moon, date, observer, true, true);
  const moonHz = Astronomy.Horizon(date, observer, moonEq.ra, moonEq.dec, "normal");
  const moonPhaseName = getMoonPhaseLabel(moonAngle);
  const moonIllumination = Math.round(moonIllum.phase_fraction * 100);
  const moonDistanceKm = Math.round(moonIllum.geo_dist * 149597870.7);
  const moonLightTimeText = `${(moonDistanceKm / 299792.458).toFixed(1)}초`;
  const moonAvgPercent = Number(((moonDistanceKm / 384400) * 100).toFixed(1));
  const moonDistanceNote =
    moonDistanceKm < 368000
      ? "한 달 중 가장 가까운 시기"
      : moonDistanceKm > 400000
        ? "한 달 중 가장 먼 시기"
        : "평균 거리 부근";
  const moonDirection =
    moonHz.altitude > 0 ? azimuthToExact8(moonHz.azimuth) : "지평선 아래(현재 안 보임)";

  const byDirection: Record<"동" | "서" | "남" | "북", SkyBody[]> = {
    동: [],
    서: [],
    남: [],
    북: [],
  };

  if (moonHz.altitude > 3) {
    const dir = azimuthToCardinal4(moonHz.azimuth);
    byDirection[dir].push({
      name: `달 (${moonPhaseName.split("(")[0]})`,
      type: "달",
      direction: dir,
      exactDir: azimuthToExact8(moonHz.azimuth),
      altitude: Math.round(moonHz.altitude),
      azimuth: Math.round(moonHz.azimuth),
      magnitude: Number(moonIllum.mag.toFixed(1)),
      feature: `밝기 ${moonIllumination}% · 거리 약 ${moonDistanceKm.toLocaleString("ko-KR")}km`,
    });
  }

  // 행성 (고도 8° 이상 & 충분히 밝은 경우)
  for (const p of PLANETS) {
    const eq = Astronomy.Equator(p.body, date, observer, true, true);
    const hz = Astronomy.Horizon(date, observer, eq.ra, eq.dec, "normal");
    const illum = Astronomy.Illumination(p.body, date);
    if (hz.altitude > 8 && illum.mag < 2.2) {
      const dir = azimuthToCardinal4(hz.azimuth);
      byDirection[dir].push({
        name: p.name,
        type: "행성",
        direction: dir,
        exactDir: azimuthToExact8(hz.azimuth),
        altitude: Math.round(hz.altitude),
        azimuth: Math.round(hz.azimuth),
        magnitude: Number(illum.mag.toFixed(1)),
        feature: p.feature,
      });
    }
  }

  // 주요 밝은 별 (고도 12° 이상, 북극성은 5° 이상)
  for (const star of BRIGHT_STARS) {
    const hz = Astronomy.Horizon(date, observer, star.raHours, star.decDeg, "normal");
    const minAlt = star.name === "북극성" ? 5 : 12;
    if (hz.altitude > minAlt) {
      const dir = azimuthToCardinal4(hz.azimuth);
      byDirection[dir].push({
        name: star.name,
        type: "별",
        direction: dir,
        exactDir: azimuthToExact8(hz.azimuth),
        altitude: Math.round(hz.altitude),
        azimuth: Math.round(hz.azimuth),
        magnitude: star.mag,
        feature: star.feature,
      });
    }
  }

  // 방위별 가장 밝은 순서대로 최대 3개씩 정렬 (북쪽은 북극성 우선 포함)
  let visibleCount = 0;
  (["동", "서", "남", "북"] as const).forEach((dir) => {
    byDirection[dir].sort((a, b) => a.magnitude - b.magnitude);
    if (dir === "북") {
      const polaris = byDirection[dir].find((x) => x.name === "북극성");
      const others = byDirection[dir].filter((x) => x.name !== "북극성").slice(0, 2);
      byDirection[dir] = polaris ? [polaris, ...others] : others;
    } else {
      byDirection[dir] = byDirection[dir].slice(0, 3);
    }
    visibleCount += byDirection[dir].length;
  });

  return {
    sunEarthKm,
    sunEarthAU,
    sunLightTimeText,
    sunDistanceNote,
    moonPhaseName,
    moonIllumination,
    moonDistanceKm,
    moonLightTimeText,
    moonAvgPercent,
    moonDistanceNote,
    moonAltitude: Math.round(moonHz.altitude),
    moonDirection,
    visibleCount,
    byDirection,
    solarTerm,
    sunLongitudeDeg,
    nextSolarTerm,
    daysToNextTerm,
    dayLengthToday,
    dayLengthWinterSolstice,
    dayLengthSummerSolstice,
    seasonKey,
    isSouthernHemisphere,
    seasonalNature,
  };
}

// 3번 문화 처방 상단 한 줄 안내 (선택한 지역 · 시간대 · 실시간 날씨 연결)
export function buildCultureContextLine(
  locationLabel: string,
  weather: WeatherReport | null,
  isSouthernHemisphere: boolean,
  mealTab: "morning" | "lunch" | "evening",
): string {
  const slotIdx = mealTab === "morning" ? 0 : mealTab === "lunch" ? 1 : 2;
  const slotName = mealTab === "morning" ? "아침" : mealTab === "lunch" ? "점심" : "저녁";
  const seasonNote = isSouthernHemisphere ? " · 남반구 현지 계절 반영" : "";

  if (!weather) {
    return `${locationLabel}의 ${slotName} 분위기에 가볍게 어울리는 작품들을 골라 보았습니다.${seasonNote}`;
  }

  const slot = weather.slots[slotIdx];
  if (slot.condition.includes("눈")) {
    return `눈 소식이 있는 ${locationLabel}의 ${slotName}(${slot.temp}°C), 따뜻한 음료와 함께 천천히 즐겨 보세요.${seasonNote}`;
  }
  if (slot.condition.includes("비") || slot.condition.includes("소나기") || slot.rainProb >= 50) {
    return `비 소식이 있는 ${locationLabel}의 ${slotName}(${slot.temp}°C), 차분히 머물며 보기 좋은 조합입니다.${seasonNote}`;
  }
  if (slot.condition.includes("맑음")) {
    return `맑은 ${locationLabel}의 ${slotName}(${slot.temp}°C), 가벼운 마음으로 함께하기 좋은 분위기입니다.${seasonNote}`;
  }
  return `${slot.condition} 날씨의 ${locationLabel} ${slotName}(${slot.temp}°C)에 어울리는 감성을 가볍게 추천드립니다.${seasonNote}`;
}

// 오늘의 문화 처방 세트 선택 (계절 + 날짜 기반 순환)
export function getCultureSetForDate(dateStr: string, seasonKey: SeasonKey): DayCultureSet {
  const list = CULTURE_SETS[seasonKey] ?? CULTURE_SETS.winter;
  const daySeed = Number(dateStr.replaceAll("-", "")) || 1;
  return list[daySeed % list.length];
}

// 날씨 타입 (Open-Meteo 08:00 / 14:00 / 20:00)
export type WeatherSlot = {
  label: "오전 8시" | "오후 2시" | "오후 8시";
  temp: number;
  feelsLike: number;
  rainProb: number;
  windSpeed: number;
  condition: string;
  icon: string;
};

export type WeatherReport = {
  date: string;
  slots: WeatherSlot[];
  minTemp: number;
  maxTemp: number;
  swing: number;
};

function weatherCodeToText(code: number): { condition: string; icon: string } {
  if (code === 0) return { condition: "맑음", icon: "☀️" };
  if (code === 1 || code === 2) return { condition: "구름 조금", icon: "🌤️" };
  if (code === 3) return { condition: "흐림", icon: "☁️" };
  if (code === 45 || code === 48) return { condition: "안개", icon: "🌫️" };
  if (code >= 51 && code <= 67) return { condition: "비", icon: "🌧️" };
  if (code >= 71 && code <= 77) return { condition: "눈", icon: "❄️" };
  if (code >= 80 && code <= 82) return { condition: "소나기", icon: "🌦️" };
  if (code >= 85 && code <= 86) return { condition: "눈 소나기", icon: "🌨️" };
  if (code >= 95) return { condition: "천둥번개", icon: "⛈️" };
  return { condition: "보통", icon: "🌤️" };
}

export async function fetchWeatherReport(
  lat: number,
  lon: number,
  dateStr: string,
): Promise<WeatherReport> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m&timezone=auto&start_date=${dateStr}&end_date=${dateStr}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`날씨 조회 실패 (HTTP ${res.status})`);
  }
  const json = await res.json();
  const h = json.hourly;
  const targets: Array<{ idx: number; label: WeatherSlot["label"] }> = [
    { idx: 8, label: "오전 8시" },
    { idx: 14, label: "오후 2시" },
    { idx: 20, label: "오후 8시" },
  ];

  const slots: WeatherSlot[] = targets.map(({ idx, label }) => {
    const code = Number(h?.weather_code?.[idx] ?? 0);
    const { condition, icon } = weatherCodeToText(code);
    return {
      label,
      temp: Math.round(Number(h?.temperature_2m?.[idx] ?? 0)),
      feelsLike: Math.round(Number(h?.apparent_temperature?.[idx] ?? 0)),
      rainProb: Math.round(Number(h?.precipitation_probability?.[idx] ?? 0)),
      windSpeed: Number(Number(h?.wind_speed_10m?.[idx] ?? 0).toFixed(1)),
      condition,
      icon,
    };
  });

  const allTemps = (h?.temperature_2m ?? []).map((v: number) => Number(v));
  const minTemp = allTemps.length ? Math.round(Math.min(...allTemps)) : slots[0].temp;
  const maxTemp = allTemps.length ? Math.round(Math.max(...allTemps)) : slots[1].temp;

  return {
    date: dateStr,
    slots,
    minTemp,
    maxTemp,
    swing: Math.max(0, maxTemp - minTemp),
  };
}

// 지역명 검색 (내장 한국 주요 지역 사전 → Open-Meteo 무료 지오코딩 폴백)
export async function searchKoreanOrGlobalLocation(rawQuery: string): Promise<GeoLocation | null> {
  const q = rawQuery.trim().replace(/\s+/g, " ");
  if (!q) return DEFAULT_LOCATION;

  const compact = q.replace(/\s+/g, "");
  for (const [key, loc] of Object.entries(KOREA_PRESETS)) {
    if (compact === key || compact.includes(key)) {
      return loc;
    }
  }

  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=ko&format=json`,
  );
  if (!res.ok) return null;
  const json = await res.json();
  const first = Array.isArray(json.results) ? json.results[0] : null;
  if (!first) return null;

  const parts = [first.admin1, first.name].filter(Boolean);
  return {
    label: [...new Set(parts)].join(" "),
    lat: Number(first.latitude),
    lon: Number(first.longitude),
  };
}

export type OutfitGender = "male" | "female";
export type OutfitAgeBand = "20-30" | "40-50" | "60+";

export type OutfitColorSwatch = {
  label: string;
  hex: string;
  alt?: string;
};

export type OutfitRecommendation = {
  moodTitle: string;
  moodNote: string;
  outer: string;
  top: string;
  bottom: string;
  accessories: string;
  colors: {
    outer: OutfitColorSwatch;
    top: OutfitColorSwatch;
    bottom: OutfitColorSwatch;
    accessories: OutfitColorSwatch;
  };
  tips: string[];
};

type PalettePreset = {
  moodTitle: string;
  outer: OutfitColorSwatch;
  top: OutfitColorSwatch;
  bottom: OutfitColorSwatch;
  accessories: OutfitColorSwatch;
};

// 날짜·성별·나이대·날씨에 따라 하루씩 가볍게 돌아가는 배색 참고 세트
function pickOutfitPalette(
  feelsLike: number,
  isCloudyOrWet: boolean,
  isMale: boolean,
  ageBand: OutfitAgeBand,
  dateStr?: string,
): { moodTitle: string; moodNote: string; colors: OutfitRecommendation["colors"] } {
  const daySeed = dateStr ? Number(dateStr.replaceAll("-", "")) || 0 : 0;

  const coldPalettes: PalettePreset[] = isMale
    ? [
        {
          moodTitle: "차분하고 포근한 겨울 분위기",
          outer: { label: "네이비", hex: "#24344D", alt: "또는 검정" },
          top: {
            label: ageBand === "60+" ? "아이보리" : "크림",
            hex: "#F5F0E6",
            alt: "얼굴 환해지는 톤",
          },
          bottom: { label: "차콜 그레이", hex: "#4B5056", alt: "또는 진청" },
          accessories: { label: "버건디·브라운", hex: "#7C303A", alt: "작은 포인트" },
        },
        {
          moodTitle: "따뜻하고 단정한 클래식 분위기",
          outer: { label: "다크 브라운", hex: "#594132", alt: "또는 차콜" },
          top: { label: "오트밀", hex: "#E4D8C5", alt: "또는 연회색" },
          bottom: { label: "네이비", hex: "#26374F", alt: "또는 검정" },
          accessories: { label: "카멜·베이지", hex: "#B68D60", alt: "부드러운 포인트" },
        },
        {
          moodTitle: "깔끔하고 도시적인 겨울 분위기",
          outer: { label: "차콜", hex: "#3F444A", alt: "또는 다크 네이비" },
          top: {
            label: ageBand === "60+" ? "연하늘" : "라이트 그레이",
            hex: ageBand === "60+" ? "#C9DDF0" : "#D3D6DA",
            alt: "또는 화이트",
          },
          bottom: { label: "블랙·딥그레이", hex: "#2E3033", alt: "무난한 기본색" },
          accessories: { label: "딥 올리브", hex: "#556147", alt: "또는 브라운" },
        },
        {
          moodTitle: "여유롭고 편안한 산책 분위기",
          outer: { label: "카키·올리브", hex: "#5A6550", alt: "또는 네이비" },
          top: { label: "아이보리·베이지", hex: "#EFE8DC", alt: "따뜻한 밝은 톤" },
          bottom: { label: "중청·다크그레이", hex: "#4B5C70", alt: "편한 색" },
          accessories: { label: "월넛 브라운", hex: "#7B5B41", alt: "자연스러운 톤" },
        },
      ]
    : [
        {
          moodTitle: "포근하고 우아한 겨울 분위기",
          outer: { label: "네이비", hex: "#263750", alt: "또는 블랙" },
          top: { label: "크림·아이보리", hex: "#F7F1E7", alt: "환해 보이는 톤" },
          bottom: { label: "차콜 그레이", hex: "#52565C", alt: "또는 진청" },
          accessories: { label: "로즈·버건디", hex: "#8B4150", alt: "은은한 포인트" },
        },
        {
          moodTitle: "부드럽고 따뜻한 모카 분위기",
          outer: { label: "카멜·베이지", hex: "#BC9874", alt: "또는 브라운" },
          top: { label: "아이보리", hex: "#F5EFE6", alt: "또는 연베이지" },
          bottom: { label: "초코 브라운", hex: "#564236", alt: "또는 검정" },
          accessories: { label: "머플러 크림·골드", hex: "#DEC7A8", alt: "따뜻한 느낌" },
        },
        {
          moodTitle: "단정하고 세련된 겨울 분위기",
          outer: { label: "그레이·오트밀", hex: "#B9B7B2", alt: "또는 차콜" },
          top: {
            label: ageBand === "60+" ? "연핑크·라벤더" : "연블루·화이트",
            hex: ageBand === "60+" ? "#E8CED4" : "#D4E2EE",
            alt: "부드러운 밝은 톤",
          },
          bottom: { label: "블랙·네이비", hex: "#2F3238", alt: "깔끔한 기본색" },
          accessories: { label: "소프트 실버·그레이", hex: "#9FA4AB", alt: "잔잔한 포인트" },
        },
        {
          moodTitle: "차분하고 온화한 산책 분위기",
          outer: { label: "세이지·카키", hex: "#6B7865", alt: "또는 네이비" },
          top: { label: "오트밀 크림", hex: "#EFE7DA", alt: "또는 화이트" },
          bottom: { label: "베이지·차콜", hex: "#766F66", alt: "무난한 색" },
          accessories: { label: "코코아 브라운", hex: "#7E604B", alt: "포근한 마무리" },
        },
      ];

  const mildPalettes: PalettePreset[] = isMale
    ? [
        {
          moodTitle: "산뜻하고 깔끔한 간절기 분위기",
          outer: { label: "베이지", hex: "#CDB89D", alt: "또는 네이비" },
          top: { label: "화이트·아이보리", hex: "#F7F6F2", alt: "기본 밝은 톤" },
          bottom: { label: "네이비", hex: "#2C3E58", alt: "또는 차콜" },
          accessories: { label: "탄 브라운", hex: "#8B6240", alt: "구두·벨트 톤" },
        },
        {
          moodTitle: "가볍고 여유로운 나들이 분위기",
          outer: { label: "올리브·카키", hex: "#68735B", alt: "또는 그레이" },
          top: { label: "오트밀", hex: "#E7DFD2", alt: "또는 화이트" },
          bottom: { label: "연청·중청", hex: "#6682A0", alt: "또는 면 베이지" },
          accessories: { label: "브라운·화이트", hex: "#8C6F56", alt: "편안한 톤" },
        },
        {
          moodTitle: "청량하고 단정한 출근 분위기",
          outer: { label: "네이비", hex: "#2A3A52", alt: "또는 차콜" },
          top: { label: "연하늘·소라색", hex: "#CFE2F2", alt: "또는 화이트" },
          bottom: { label: "라이트 그레이·베이지", hex: "#C2BFB8", alt: "가벼운 색" },
          accessories: { label: "다크 브라운", hex: "#5A4434", alt: "단정한 마무리" },
        },
      ]
    : [
        {
          moodTitle: "부드럽고 산뜻한 간절기 분위기",
          outer: { label: "베이지·트렌치", hex: "#D1BBA0", alt: "또는 아이보리" },
          top: { label: "화이트·크림", hex: "#FAF7F2", alt: "또는 연하늘" },
          bottom: { label: "네이비·연청", hex: "#384E6B", alt: "깔끔한 기본색" },
          accessories: { label: "브라운·스카프 포인트", hex: "#946A49", alt: "가볍게 더하기" },
        },
        {
          moodTitle: "화사하고 편안한 봄·가을 분위기",
          outer: { label: "라이트 그레이", hex: "#C7C9CC", alt: "또는 네이비" },
          top: { label: "연살구·연핑크", hex: "#F2D5CF", alt: "또는 아이보리" },
          bottom: { label: "크림·차콜", hex: "#5D5E63", alt: "부담 없는 톤" },
          accessories: { label: "카멜·골드 톤", hex: "#C09A6B", alt: "부드러운 포인트" },
        },
        {
          moodTitle: "맑고 차분한 일상 분위기",
          outer: { label: "소프트 카키", hex: "#7C8770", alt: "또는 베이지" },
          top: { label: "화이트", hex: "#F8F8F6", alt: "또는 연베이지" },
          bottom: { label: "베이지·데님", hex: "#B7A68F", alt: "편안한 색" },
          accessories: { label: "네이비·에코백 톤", hex: "#33445E", alt: "산뜻한 포인트" },
        },
      ];

  const warmPalettes: PalettePreset[] = [
    {
      moodTitle: "시원하고 가벼운 여름 분위기",
      outer: { label: "화이트·연그레이", hex: "#F1F3F5", alt: "가방 속 얇은 겉옷" },
      top: { label: "연하늘·소라색", hex: "#CEE3F5", alt: "또는 화이트" },
      bottom: { label: "라이트 그레이·베이지", hex: "#C8C6C0", alt: "시원한 톤" },
      accessories: { label: "라탄 베이지·화이트", hex: "#DAC6A5", alt: "햇볕 가리는 톤" },
    },
    {
      moodTitle: "청량하고 상쾌한 야외 분위기",
      outer: { label: "아이보리", hex: "#F6F2EA", alt: "필요 시 얇은 셔츠" },
      top: { label: "세이지·연민트", hex: "#C9DBD0", alt: "또는 화이트" },
      bottom: { label: "샌드 베이지", hex: "#D6C5AA", alt: "또는 연청" },
      accessories: { label: "브라운·화이트", hex: "#8B7157", alt: "가벼운 포인트" },
    },
    {
      moodTitle: "단정하고 시원한 도심 분위기",
      outer: { label: "연블루·화이트", hex: "#DCE7F2", alt: "냉방 대비용" },
      top: { label: "화이트", hex: "#FAFAFA", alt: "깨끗한 기본색" },
      bottom: { label: "네이비·슬레이트", hex: "#3B4B61", alt: "또는 그레이" },
      accessories: { label: "실버·베이지", hex: "#B9BDC2", alt: "가벼운 마무리" },
    },
  ];

  const pool =
    feelsLike <= 6 ? coldPalettes : feelsLike <= 19 ? mildPalettes : warmPalettes;
  const picked = pool[Math.abs(daySeed) % pool.length];

  const moodNote = isCloudyOrWet
    ? "흐리거나 눈·비 소식이 있는 날씨에 어울리는 색 조합을 가볍게 제안드려요. 꼭 이대로가 아니어도 집에 있는 비슷한 톤으로 편하게 입으시면 충분합니다."
    : "오늘 날씨에 전체적으로 어울리는 분위기를 가볍게 추천드려요. 꼭 이 색이 아니어도 평소 즐겨 입으시는 비슷한 톤으로 편안하게 맞춰 보세요.";

  return {
    moodTitle: picked.moodTitle,
    moodNote,
    colors: {
      outer: picked.outer,
      top: picked.top,
      bottom: picked.bottom,
      accessories: picked.accessories,
    },
  };
}

// 실제 08/14/20시 날씨 + 성별·나이대·날짜 기반 출근·외출 상세 옷차림(색감 참고 포함) 생성
export function buildOutfitTips(
  weather: WeatherReport | null,
  gender: OutfitGender = "male",
  ageBand: OutfitAgeBand = "60+",
  dateStr?: string,
): OutfitRecommendation {
  if (!weather) {
    return {
      moodTitle: "편안하고 무난한 일상 분위기",
      moodNote:
        "날씨를 불러오는 중이라 기본 톤만 가볍게 안내드려요. 집에 있는 편한 색으로 자유롭게 맞춰 보세요.",
      outer: "날씨 정보를 불러온 뒤 기온에 맞는 겉옷을 안내해 드립니다.",
      top: "체감온도에 맞춰 조절하기 좋은 상의를 준비해 주세요.",
      bottom: "활동하기 편안한 하의를 선택해 주세요.",
      accessories: "외출 전 최신 기상 정보를 한 번 더 확인해 주세요.",
      colors: {
        outer: { label: "네이비", hex: "#2A3A52", alt: "또는 검정" },
        top: { label: "아이보리", hex: "#F5F0E6", alt: "또는 화이트" },
        bottom: { label: "차콜", hex: "#4B5056", alt: "또는 진청" },
        accessories: { label: "브라운", hex: "#8B6240", alt: "가벼운 포인트" },
      },
      tips: ["외출 전 최신 기상 정보를 한 번 더 확인해 주세요."],
    };
  }

  const morning = weather.slots[0];
  const afternoon = weather.slots[1];
  const maxRain = Math.max(...weather.slots.map((s) => s.rainProb));
  const maxWind = Math.max(...weather.slots.map((s) => s.windSpeed));
  const hasSnow = weather.slots.some((s) => s.condition.includes("눈"));
  const isCloudyOrWet =
    hasSnow ||
    maxRain >= 40 ||
    weather.slots.some((s) => s.condition.includes("흐림"));
  const isMale = gender === "male";

  const palette = pickOutfitPalette(
    morning.feelsLike,
    isCloudyOrWet,
    isMale,
    ageBand,
    dateStr,
  );

  let outer = "";
  let top = "";
  let bottom = "";
  let accessories = "";

  if (morning.feelsLike <= 0) {
    outer = isMale
      ? ageBand === "20-30"
        ? "두꺼운 롱·숏 패딩 또는 헤비 울코트"
        : "방풍·보온이 잘 되는 두꺼운 다운 패딩 또는 캐시미어 롱코트"
      : ageBand === "20-30"
        ? "롱패딩·푸퍼 패딩 또는 두꺼운 핸드메이드 울코트"
        : "목까지 따뜻하게 감싸는 경량·다운 롱패딩 또는 두꺼운 울코트";
    top = isMale
      ? ageBand === "60+"
        ? "기모 기능성 내의 + 도톰한 울 니트 또는 목폴라"
        : "발열 내의 + 두꺼운 니트·플리스 집업"
      : ageBand === "60+"
        ? "발열 내의 + 포근한 캐시미어·울 터틀넥 또는 니트 가디건"
        : "히트텍·내의 + 두꺼운 니트 또는 기모 맨투맨";
    bottom = isMale
      ? "기모 안감 슬랙스·골덴(코듀로이) 바지 + 발목까지 오는 두꺼운 양말"
      : ageBand === "20-30"
        ? "기모 슬랙스·울 와이드팬츠 또는 두꺼운 기모 레깅스+치마"
        : "안감이 따뜻한 기모 바지·울 혼방 일자팬츠";
    accessories = hasSnow
      ? "울 목도리 · 방한 장갑 · 귀를 가리는 모자 · 미끄럼 방지 방한화"
      : "목도리 · 가죽/니트 장갑 · 보온성 좋은 단화나 부츠";
  } else if (morning.feelsLike <= 6) {
    outer = isMale
      ? ageBand === "20-30"
        ? "울 코트 · 경량 패딩 · 패딩 베스트 레이어드"
        : "깔끔한 하프 울코트 또는 퀄팅·경량 패딩 자켓"
      : ageBand === "20-30"
        ? "핸드메이드 코트 · 트위드 자켓+경량 이너 패딩"
        : "가볍고 따뜻한 퀄팅 패딩 또는 얇은 울 롱코트";
    top = isMale
      ? "셔츠 + 라운드 니트(또는 경량 가디건) 레이어드"
      : "블라우스·티셔츠 + 도톰한 가디건 또는 울 니트";
    bottom = isMale
      ? ageBand === "20-30"
        ? "두꺼운 면바지(치노) · 데님 · 울 슬랙스"
        : "두툼한 면바지 또는 울 혼방 정장·세미 슬랙스"
      : ageBand === "60+"
        ? "부드러운 울·기모 혼방 밴딩 슬랙스"
        : "울 슬랙스 · 코듀로이 팬츠 또는 도톰한 롱스커트";
    accessories = "가벼운 머플러(스카프) · 보온 양말 · 편한 가죽 신발·스니커즈";
  } else if (morning.feelsLike <= 12) {
    outer = isMale
      ? ageBand === "20-30"
        ? "블루종 · 자켓 · 트렌치코트 · 간절기 가디건"
        : "클래식 자켓 · 사파리 점퍼 · 가벼운 봄·가을 코트"
      : ageBand === "20-30"
        ? "트렌치코트 · 테일러드 자켓 · 니트 가디건"
        : "산뜻한 경량 자켓 · 얇은 트렌치코트 또는 롱 가디건";
    top = isMale
      ? "긴팔 셔츠 · 얇은 니트 · 맨투맨"
      : "부드러운 긴팔 티·블라우스 + 얇은 니트 조끼";
    bottom = isMale
      ? "일반 두께 슬랙스 · 치노 팬츠 · 깔끔한 청바지"
      : "와이드 슬랙스 · 면바지 또는 미디/롱 스커트";
    accessories = "얇은 스카프(오전·저녁 대비) · 단화·로퍼·운동화";
  } else if (morning.feelsLike <= 19) {
    outer = isMale
      ? "가벼운 셔츠형 자켓 · 얇은 바람막이 · 가디건"
      : "얇은 가디건 · 린넨 자켓 · 가벼운 셔츠 아우터";
    top = isMale
      ? "옥스퍼드 셔츠 · 면 긴팔 티 · 얇은 니트"
      : "면·실크 블라우스 · 가벼운 긴팔 티셔츠";
    bottom = isMale
      ? "얇은 면바지 · 슬랙스 · 활동성 좋은 데님"
      : "가벼운 슬랙스 · 코튼 팬츠 · 롱스커트";
    accessories = "편안한 로퍼·스니커즈 · 선글라스(맑은 날)";
  } else if (morning.feelsLike <= 25) {
    outer = "외투 생략 가능 (냉방 실내 대비 얇은 셔츠·가디건 1장 휴대)";
    top = isMale
      ? "통기성 좋은 반팔 티 · 반팔 카라티 · 얇은 린넨 셔츠"
      : "시원한 반팔 블라우스 · 얇은 린넨 셔츠 · 면 티셔츠";
    bottom = isMale
      ? "얇은 면바지 · 린넨 팬츠 · 가벼운 슬랙스"
      : "시원한 린넨·와이드 팬츠 또는 산뜻한 롱스커트";
    accessories = "통풍 잘되는 스니커즈·로퍼 · 얇은 양산(햇볕 강한 날)";
  } else {
    outer = "외투 불필요 (에어컨 강한 곳 대비 얇은 숄·가디건만 가방에)";
    top = isMale
      ? "기능성 쿨 티셔츠 · 린넨 반팔 셔츠"
      : "통풍 좋은 민소매+얇은 셔츠 · 린넨 블라우스";
    bottom = isMale
      ? "린넨·시어서커 바지 또는 쿨링 소재 팬츠"
      : "시원한 와이드 린넨 팬츠 또는 가벼운 롱원피스";
    accessories = "모자·양산 · 선글라스 · 시원한 샌들·메쉬 운동화";
  }

  const tips: string[] = [];
  if (weather.swing >= 8) {
    tips.push(`일교차가 ${weather.swing}°C로 큽니다. 벗고 입기 쉬운 겉옷을 챙기세요.`);
  }
  if (hasSnow) {
    tips.push("눈 소식이 있습니다. 미끄럼 방지 신발과 평소보다 여유 있는 출발을 권장합니다.");
  } else if (maxRain >= 40) {
    tips.push(`강수 확률 최대 ${maxRain}%입니다. 접이식 우산을 가방에 꼭 챙겨 주세요.`);
  }
  if (maxWind >= 20) {
    tips.push("바람이 다소 강해 체감온도가 낮습니다. 방풍 겉옷이 도움이 됩니다.");
  }
  if (afternoon.temp >= 24 && maxRain < 40) {
    tips.push("오후 햇볕이 따갑습니다. 선크림·물병을 함께 챙기시면 좋습니다.");
  }
  if (ageBand === "60+" && morning.feelsLike <= 8) {
    tips.push("목·무릎·발목을 따뜻하게 감싸 주시면 체온 유지에 훨씬 유리합니다.");
  }
  if (tips.length === 0) {
    tips.push("큰 기상 변수 없이 걷기 무난한 날입니다. 따뜻한 물 한 잔과 가볍게 출발해 보세요.");
  }

  return {
    moodTitle: palette.moodTitle,
    moodNote: palette.moodNote,
    outer,
    top,
    bottom,
    accessories,
    colors: palette.colors,
    tips,
  };
}

// 5번: 살아온 날 수 / 살아갈 날 수 계산 (오늘 포함 · 년/개월/일 표시 · 100% 브라우저 내 계산)
export type LifeDaysResult = {
  livedDays: number;
  livedYmdText: string;
  remainingDays: number;
  remainingYmdText: string;
  progressPercent: number;
  remainingPercent: number;
  targetDateStr: string;
  ageYears: number;
  healthLuck: { score: number; message: string };
  moneyLuck: { score: number; message: string };
  relationLuck: { score: number; message: string };
};

function seededPick<T>(seed: number, list: T[]): T {
  const idx = Math.abs(seed) % list.length;
  return list[idx];
}

// 두 날짜 사이를 정확한 달력 기준 "??년 ??개월 ?일"로 계산
function diffCalendarYmd(startStr: string, endStr: string, addOneDay: boolean): string {
  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endStr.split("-").map(Number);
  const endUtc = new Date(Date.UTC(ey, em - 1, ed + (addOneDay ? 1 : 0)));
  let y = endUtc.getUTCFullYear() - sy;
  let m = endUtc.getUTCMonth() + 1 - sm;
  let d = endUtc.getUTCDate() - sd;

  if (d < 0) {
    const prevMonthLastDay = new Date(
      Date.UTC(endUtc.getUTCFullYear(), endUtc.getUTCMonth(), 0),
    ).getUTCDate();
    d += prevMonthLastDay;
    m -= 1;
  }
  if (m < 0) {
    m += 12;
    y -= 1;
  }
  if (y < 0) return "0년 0개월 0일";
  return `${y}년 ${m}개월 ${d}일`;
}

export function calculateLifeAndFortune(
  birthDateStr: string,
  birthTimeStr: string,
  targetAgeOrDate: { mode: "age"; age: number } | { mode: "date"; dateStr: string },
  todayStr: string,
): LifeDaysResult | null {
  const birthClean = birthDateStr.trim().replace(/[.\/]/g, "-");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthClean)) return null;
  const safeTime = /^\d{2}:\d{2}$/.test(birthTimeStr) ? birthTimeStr : "00:00";

  const [by, bm, bd] = birthClean.split("-").map(Number);
  const [tyNow, tmNow, tdNow] = todayStr.split("-").map(Number);
  const birthUtc = Date.UTC(by, bm - 1, bd);
  const todayUtc = Date.UTC(tyNow, tmNow - 1, tdNow);
  if (Number.isNaN(birthUtc) || Number.isNaN(todayUtc) || birthUtc > todayUtc) return null;

  let targetDateStr = "";
  if (targetAgeOrDate.mode === "age") {
    const targetYear = by + Math.max(1, Math.min(130, targetAgeOrDate.age));
    // 윤년 2월 29일생 안전 보정
    const isLeap =
      (targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0;
    const safeDay = bm === 2 && bd === 29 && !isLeap ? 28 : bd;
    targetDateStr = `${targetYear}-${String(bm).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
  } else {
    targetDateStr = targetAgeOrDate.dateStr.trim().replace(/[.\/]/g, "-");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDateStr)) return null;
  const [gy, gm, gd] = targetDateStr.split("-").map(Number);
  const targetUtc = Date.UTC(gy, gm - 1, gd);
  if (Number.isNaN(targetUtc) || targetUtc <= birthUtc) return null;

  const dayMs = 1000 * 60 * 60 * 24;
  // 오늘을 포함해서 계산 (+1일)
  const livedDays = Math.floor((todayUtc - birthUtc) / dayMs) + 1;
  const remainingDays = Math.max(0, Math.floor((targetUtc - todayUtc) / dayMs));
  const totalDays = Math.max(1, livedDays + remainingDays);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((livedDays / totalDays) * 1000) / 10),
  );
  const remainingPercent = Number(Math.max(0, 100 - progressPercent).toFixed(1));
  const ageYears = Math.floor((livedDays - 1) / 365.2425);
  const livedYmdText = `${diffCalendarYmd(birthClean, todayStr, true)}차`;
  const remainingYmdText =
    remainingDays === 0 ? "0년 0개월 0일" : diffCalendarYmd(todayStr, targetDateStr, false);

  // 날짜 + 생년월일시 조합의 마음 챙김 일일 운세 (재미용 참고 메시지)
  const seedBase = Number(birthClean.replaceAll("-", "")) + Number(todayStr.replaceAll("-", "")) * 7 + Number(safeTime.replace(":", ""));

  const healthMsgs = [
    "아침 미지근한 물 한 잔과 가벼운 목·어깨 스트레칭이 하루 컨디션을 살려 줍니다.",
    "무리한 일정보다는 점심 뒤 15분 햇볕 산책이 몸의 리듬을 단단히 채워 줍니다.",
    "눈의 피로를 자주 풀어 주시고, 저녁에는 따뜻한 차와 일찍 쉬는 밤이 좋습니다.",
    "호흡이 편안해지는 날입니다. 평소 미뤄 둔 가벼운 운동을 시작하기 알맞습니다.",
  ];
  const moneyMsgs = [
    "작은 지출을 한 번 더 점검하면 생각보다 든든한 여유가 생기는 날입니다.",
    "큰 결정보다는 꼭 필요한 살림과 오래 쓸 가치에 집중하면 만족이 큽니다.",
    "잊고 있던 혜택이나 할인, 환급 안내를 가볍게 살펴보기에 좋은 흐름입니다.",
    "차분하게 숫자를 정리할수록 마음이 편안해지고 알찬 계획이 잡힙니다.",
  ];
  const relationMsgs = [
    "먼저 건네는 짧은 안부 한마디가 오랜 인연을 더욱 따뜻하게 이어 줍니다.",
    "상대의 이야기를 끝까지 들어주는 여유가 기분 좋은 공감을 불러옵니다.",
    "가까운 가족·지인에게 ‘고맙다’는 표현을 아끼지 않으면 좋은 기운이 번집니다.",
    "부담 없는 대화 속에서 뜻밖의 반가운 소식이나 도움을 만나기 좋습니다.",
  ];

  return {
    livedDays,
    livedYmdText,
    remainingDays,
    remainingYmdText,
    progressPercent,
    remainingPercent,
    targetDateStr,
    ageYears,
    healthLuck: {
      score: 70 + (Math.abs(seedBase * 3) % 28),
      message: seededPick(seedBase + 1, healthMsgs),
    },
    moneyLuck: {
      score: 68 + (Math.abs(seedBase * 5) % 29),
      message: seededPick(seedBase + 2, moneyMsgs),
    },
    relationLuck: {
      score: 72 + (Math.abs(seedBase * 11) % 26),
      message: seededPick(seedBase + 3, relationMsgs),
    },
  };
}
