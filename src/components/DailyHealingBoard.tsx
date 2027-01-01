"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CultureItem } from "@/data/culture-curation";
import {
  fetchCultureWikiDetail,
  getCultureEnjoyTip,
  getCultureExternalLinks,
  type CultureWikiDetail,
} from "@/lib/culture-detail";
import {
  buildCultureContextLine,
  buildKstDate,
  buildOutfitTips,
  calculateLifeAndFortune,
  computeSkyReport,
  DEFAULT_LOCATION,
  fetchWeatherReport,
  getCultureSetForDate,
  getKstDateString,
  searchKoreanOrGlobalLocation,
  type GeoLocation,
  type OutfitAgeBand,
  type OutfitGender,
  type WeatherReport,
} from "@/lib/daily-healing";
import {
  buildFortuneBundle,
  type FortuneMode,
} from "@/lib/fortune-profile";

type MealTab = "morning" | "lunch" | "evening";

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult:
    | ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

type WindowWithSpeech = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

const LIFE_STORAGE_KEY = "ajoa-life-profile-v3";
const OUTFIT_STORAGE_KEY = "ajoa-outfit-pref";
const WEATHER_CACHE_STORAGE_KEY = "ajoa-weather-cache-v1";
const WEATHER_FORECAST_TTL_MS = 60 * 60 * 1000; // 예보 날: 1시간 기억 후 백그라운드 갱신
const MAX_WEATHER_CACHE_ENTRIES = 12;

type WeatherCacheItem = {
  key: string;
  data: WeatherReport;
  fetchedAt: number;
};

function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

// 08시·14시·20시 세 시간대가 이미 확정된 뒤 받아 둔 캐시인지 판단 (예보였던 아침 데이터를 밤에 한 번만 확정 갱신 후 영구 기억)
function isCachedWeatherSettled(
  dateStr: string,
  lat: number,
  lon: number,
  fetchedAt: number,
): boolean {
  const now = new Date();
  const kstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const todayKst = kstNow.toISOString().slice(0, 10);
  const yesterdayKst = shiftDateStr(todayKst, -1);

  // 어제보다 이전 날짜는 다음날 09:00 KST 이후 받아 둔 기록이면 전 세계 어디서나 확정됨
  if (dateStr < yesterdayKst) {
    const nextDayMs = Date.parse(`${shiftDateStr(dateStr, 1)}T09:00:00+09:00`);
    return fetchedAt >= nextDayMs;
  }
  // 한국 좌표는 해당 날 밤 21시 KST 이후에 받아 둔 기록이면 08/14/20시 모두 확정됨
  const isKorea = lat >= 33 && lat <= 39 && lon >= 124 && lon <= 132;
  if (isKorea && dateStr <= todayKst) {
    const settledMs = Date.parse(`${dateStr}T21:00:00+09:00`);
    return fetchedAt >= settledMs;
  }
  return false;
}

function readPersistedWeatherCache(): Map<string, WeatherCacheItem> {
  const map = new Map<string, WeatherCacheItem>();
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_STORAGE_KEY);
    if (!raw) return map;
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return map;
    for (const item of arr) {
      if (item && typeof item.key === "string" && item.data && Number(item.fetchedAt) > 0) {
        map.set(item.key, item as WeatherCacheItem);
      }
    }
  } catch {
    // 저장소 접근 불가 시 빈 캐시로 안전 진행
  }
  return map;
}

function savePersistedWeatherCache(map: Map<string, WeatherCacheItem>) {
  try {
    const sorted = Array.from(map.values())
      .sort((a, b) => b.fetchedAt - a.fetchedAt)
      .slice(0, MAX_WEATHER_CACHE_ENTRIES);
    window.localStorage.setItem(WEATHER_CACHE_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // 저장 용량 초과·차단 시 조용히 무시
  }
}

function MicButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
        active
          ? "border-red-300 bg-red-100 text-red-600"
          : "border-[#DCC9B4] bg-white text-[#6E4F35] hover:bg-[#F7F1E9]"
      }`}
    >
      {active ? "● 듣는 중" : "🎤 말하기"}
    </button>
  );
}

// 간단한 음성 인식 훅 (크롬·엣지 한국어 지원)
function useKoreanVoice(onResult: (spoken: string) => void) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const toggle = useCallback(() => {
    const win = window as WindowWithSpeech;
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      window.alert(
        "현재 브라우저에서는 음성 입력을 지원하지 않습니다. 크롬(Chrome) 또는 엣지(Edge)에서 이용해 주세요.",
      );
      return;
    }
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = "ko-KR";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript ?? "";
      if (spoken.trim()) onResult(spoken.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }, [listening, onResult]);

  return { listening, toggle };
}

export default function DailyHealingBoard({
  initialDateStr,
}: {
  initialDateStr: string;
}) {
  // 공통 기준: 기본값 대한민국 경기도 성남시 야탑동 · 새벽 05:00
  const [location, setLocation] = useState<GeoLocation>(DEFAULT_LOCATION);
  const [refDateStr, setRefDateStr] = useState(initialDateStr);
  const [refTimeStr, setRefTimeStr] = useState("05:00");
  const [showLocationForm, setShowLocationForm] = useState(false);
  const [locationInput, setLocationInput] = useState("");
  const [locationStatus, setLocationStatus] = useState<string | null>(null);

  // 1번: 별·행성 밝기 등급 기준표 팝업 / 2번: 글로벌 24절기 안내 팝업
  const [showMagGuide, setShowMagGuide] = useState(false);
  const [showSolarTermGuide, setShowSolarTermGuide] = useState(false);

  // 날씨 상태 (백그라운드 갱신 + 영리한 캐시: 확정된 날은 재요청 X, 예보 날은 1시간 기억)
  const weatherCacheLoadedRef = useRef(false);
  const weatherCacheRef = useRef<Map<string, WeatherCacheItem>>(new Map());
  const [weatherEntry, setWeatherEntry] = useState<WeatherCacheItem | null>(null);
  const [weatherErrorEntry, setWeatherErrorEntry] = useState<{
    key: string;
    message: string;
  } | null>(null);

  const weatherKey = `${location.lat.toFixed(3)},${location.lon.toFixed(3)},${refDateStr}`;
  const weather = weatherEntry?.data ?? null;
  const weatherError =
    weatherErrorEntry?.key === weatherKey ? weatherErrorEntry.message : null;
  const weatherRefreshing =
    weatherEntry?.key !== weatherKey && !weatherError;
  const weatherLoading = !weather && weatherRefreshing;

  // 문화 처방 탭 (아침 / 점심 / 저녁) 및 카드 클릭 상세 팝업
  const [mealTab, setMealTab] = useState<MealTab>("morning");
  const [selectedCulture, setSelectedCulture] = useState<CultureItem | null>(null);
  const [cultureWikiState, setCultureWikiState] = useState<{
    key: string;
    detail: CultureWikiDetail | null;
  } | null>(null);
  const [cultureImgFailedKey, setCultureImgFailedKey] = useState<string | null>(null);

  const selectedCultureKey = selectedCulture
    ? `${selectedCulture.kind}:${selectedCulture.title}:${selectedCulture.creator}`
    : null;
  const activeCultureWiki =
    selectedCultureKey && cultureWikiState?.key === selectedCultureKey
      ? cultureWikiState.detail
      : null;
  const cultureWikiLoading = Boolean(
    selectedCultureKey && cultureWikiState?.key !== selectedCultureKey,
  );
  const selectedCultureLinks = selectedCulture
    ? getCultureExternalLinks(selectedCulture)
    : [];
  const selectedCulturePrimaryUrl = selectedCultureLinks[0]?.href ?? "";
  const selectedCultureImageUrl =
    selectedCulture?.kind === "음악"
      ? selectedCulturePrimaryUrl
      : activeCultureWiki?.pageUrl || selectedCulturePrimaryUrl;

  // 4번: 옷차림 성별 · 나이대 선택
  const [outfitGender, setOutfitGender] = useState<OutfitGender>("male");
  const [outfitAgeBand, setOutfitAgeBand] = useState<OutfitAgeBand>("60+");

  // 5번: 나의 날 수 · 오늘의 기운 (100% 브라우저 내 계산, 서버 전송 0%)
  // 기본 예시 데이터: 1961-10-08 오전 06:00 ~ 2046-10-08
  const [birthDate, setBirthDate] = useState("1961-10-08");
  const [birthTime, setBirthTime] = useState("06:00");
  const [targetMode, setTargetMode] = useState<"age" | "date">("date");
  const [targetAge, setTargetAge] = useState(85);
  const [targetDate, setTargetDate] = useState("2046-10-08");
  const [manualFortuneMode, setManualFortuneMode] = useState<FortuneMode | null>(null);
  const [lifeVoiceNote, setLifeVoiceNote] = useState<string | null>(null);
  const [lifeFeedback, setLifeFeedback] = useState<string | null>(null);

  // 태어난 시각 입력 여부에 따른 자동 기본 모드: 생년월일시 → 사주팔자 / 생년월일만 → 별자리
  const activeFortuneMode: FortuneMode =
    manualFortuneMode ?? (birthTime.trim() ? "saju" : "zodiac");

  // 저장된 개인 설정 복원 (본인 브라우저 localStorage에만 보관)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LIFE_STORAGE_KEY);
      if (!saved) return;
      const p = JSON.parse(saved);
      const timer = window.setTimeout(() => {
        if (p.birthDate) setBirthDate(p.birthDate);
        if (p.birthTime) setBirthTime(p.birthTime);
        if (p.targetMode === "age" || p.targetMode === "date") {
          setTargetMode(p.targetMode);
        }
        if (Number(p.targetAge) > 0) setTargetAge(Number(p.targetAge));
        if (p.targetDate) setTargetDate(p.targetDate);
      }, 0);
      return () => window.clearTimeout(timer);
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    if (!birthDate) return;
    try {
      window.localStorage.setItem(
        LIFE_STORAGE_KEY,
        JSON.stringify({ birthDate, birthTime, targetMode, targetAge, targetDate }),
      );
    } catch {
      // 저장 차단 시 무시
    }
  }, [birthDate, birthTime, targetMode, targetAge, targetDate]);

  // 팝업 열려 있을 때 ESC 키로 닫기 (별 밝기 등급표 / 절기 안내 / 문화 처방 상세)
  useEffect(() => {
    if (!showMagGuide && !showSolarTermGuide && !selectedCulture) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowMagGuide(false);
        setShowSolarTermGuide(false);
        setSelectedCulture(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showMagGuide, showSolarTermGuide, selectedCulture]);

  // 선택한 문화 처방 카드의 사진·요약 정보 조회 (위키백과 무료 API, 메모리 캐시)
  useEffect(() => {
    if (!selectedCulture || !selectedCultureKey) return;
    let active = true;
    fetchCultureWikiDetail(selectedCulture).then((detail) => {
      if (!active) return;
      setCultureWikiState({ key: selectedCultureKey, detail });
    });
    return () => {
      active = false;
    };
  }, [selectedCulture, selectedCultureKey]);

  // 날씨 백그라운드 조회 (시간 HH:MM 변경 시 재요청 없음 · 확정일 영구 기억 · 예보일 1시간 기억)
  useEffect(() => {
    let active = true;
    if (!weatherCacheLoadedRef.current) {
      weatherCacheLoadedRef.current = true;
      const loaded = readPersistedWeatherCache();
      loaded.forEach((v, k) => weatherCacheRef.current.set(k, v));
    }

    const cached = weatherCacheRef.current.get(weatherKey);
    const isFresh =
      cached &&
      (isCachedWeatherSettled(refDateStr, location.lat, location.lon, cached.fetchedAt) ||
        Date.now() - cached.fetchedAt < WEATHER_FORECAST_TTL_MS);

    if (isFresh && cached) {
      const timer = window.setTimeout(() => {
        if (!active) return;
        setWeatherEntry(cached);
        setWeatherErrorEntry(null);
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }

    fetchWeatherReport(location.lat, location.lon, refDateStr)
      .then((report) => {
        if (!active) return;
        const nextEntry: WeatherCacheItem = {
          key: weatherKey,
          data: report,
          fetchedAt: Date.now(),
        };
        weatherCacheRef.current.set(weatherKey, nextEntry);
        savePersistedWeatherCache(weatherCacheRef.current);
        setWeatherEntry(nextEntry);
        setWeatherErrorEntry(null);
      })
      .catch(() => {
        if (!active) return;
        setWeatherErrorEntry({
          key: weatherKey,
          message: "날씨 정보를 잠시 불러오지 못했습니다. (예보 범위 밖 날짜일 수 있습니다.)",
        });
      });

    return () => {
      active = false;
    };
  }, [location.lat, location.lon, refDateStr, weatherKey]);

  // 천문 계산 (100% 실제 수학 공식)
  const skyReport = useMemo(() => {
    const dt = buildKstDate(refDateStr, refTimeStr);
    return computeSkyReport(dt, location);
  }, [refDateStr, refTimeStr, location]);

  // 오늘의 문화 처방
  const cultureSet = useMemo(
    () => getCultureSetForDate(refDateStr, skyReport.seasonKey),
    [refDateStr, skyReport.seasonKey],
  );

  useEffect(() => {
    try {
      const savedOutfit = window.localStorage.getItem(OUTFIT_STORAGE_KEY);
      if (!savedOutfit) return;
      const o = JSON.parse(savedOutfit);
      const timer = window.setTimeout(() => {
        if (o.gender === "male" || o.gender === "female") setOutfitGender(o.gender);
        if (o.ageBand === "20-30" || o.ageBand === "40-50" || o.ageBand === "60+") {
          setOutfitAgeBand(o.ageBand);
        }
      }, 0);
      return () => window.clearTimeout(timer);
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        OUTFIT_STORAGE_KEY,
        JSON.stringify({ gender: outfitGender, ageBand: outfitAgeBand }),
      );
    } catch {
      // 저장 차단 시 무시
    }
  }, [outfitGender, outfitAgeBand]);

  const cultureContextLine = useMemo(
    () =>
      buildCultureContextLine(
        location.label,
        weather,
        skyReport.isSouthernHemisphere,
        mealTab,
      ),
    [location.label, weather, skyReport.isSouthernHemisphere, mealTab],
  );

  const contextLabel = `${location.label} · ${refDateStr.replaceAll("-", ".")} ${refTimeStr}`;

  // 옷차림 및 외출 팁 (성별 · 나이대 · 실제 날씨 · 가벼운 색감 참고)
  const outfitInfo = useMemo(
    () => buildOutfitTips(weather, outfitGender, outfitAgeBand, refDateStr),
    [weather, outfitGender, outfitAgeBand, refDateStr],
  );

  // 살아온 날 수 · 살아갈 날 수 · 오늘의 기운
  const lifeResult = useMemo(() => {
    if (!birthDate) return null;
    return calculateLifeAndFortune(
      birthDate,
      birthTime,
      targetMode === "age"
        ? { mode: "age", age: targetAge }
        : { mode: "date", dateStr: targetDate },
      refDateStr,
    );
  }, [birthDate, birthTime, targetMode, targetAge, targetDate, refDateStr]);

  // 별자리 · 띠 · 사주팔자 기반 건강·관계·금전운 및 실제 무료 운세 링크
  const fortuneBundle = useMemo(() => {
    if (!birthDate) return null;
    return buildFortuneBundle(activeFortuneMode, birthDate, birthTime, refDateStr);
  }, [activeFortuneMode, birthDate, birthTime, refDateStr]);

  // 지역 검색 실행
  const applyLocationQuery = useCallback(async (raw: string) => {
    setLocationStatus("지역 좌표를 찾는 중입니다...");
    const found = await searchKoreanOrGlobalLocation(raw);
    if (!found) {
      setLocationStatus("지역을 찾지 못했습니다. 예: 부산, 강릉, 제주, 서울 종로");
      return;
    }
    setLocation(found);
    setLocationStatus(`기준 지역이 “${found.label}”(으)로 변경되었습니다.`);
  }, []);

  // 지역 음성 입력 ("부산 저녁 9시" 같은 말에서도 지역/시각 간단 추출)
  const locationVoice = useKoreanVoice((spoken) => {
    setLocationInput(spoken);
    const timeMatch = spoken.match(/(오전|오후|저녁|밤|새벽)?\s*(\d{1,2})\s*시/);
    if (timeMatch) {
      let hh = Number(timeMatch[2]);
      const mer = timeMatch[1];
      if ((mer === "오후" || mer === "저녁" || mer === "밤") && hh < 12) hh += 12;
      if (mer === "새벽" && hh === 12) hh = 0;
      if (hh >= 0 && hh <= 23) {
        setRefTimeStr(`${String(hh).padStart(2, "0")}:00`);
      }
    }
    const cityOnly = spoken
      .replace(/(오전|오후|저녁|밤|새벽)?\s*\d{1,2}\s*시\s*(기준|하늘|날씨)?/g, "")
      .trim();
    void applyLocationQuery(cityOnly || spoken);
  });

  // 생년월일시 음성 입력 ("1970년 5월 12일 9시 95세", "1970. 5. 12 95살" 등 유연 인식)
  const lifeVoice = useKoreanVoice((spoken) => {
    const ymd =
      spoken.match(/(\d{4})\s*[년.\-/]\s*(\d{1,2})\s*[월.\-/]\s*(\d{1,2})/) ??
      spoken.match(/(\d{2})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})/);
    const ageM = spoken.match(/(\d{2,3})\s*(세|살)/);
    const tm = spoken.match(/(오전|아침|오후|저녁|밤|새벽)?\s*(\d{1,2})\s*시/);
    let parsedDate = "";
    if (ymd) {
      const yRaw = ymd[1];
      const y =
        yRaw.length === 2
          ? Number(yRaw) > 30
            ? `19${yRaw}`
            : `20${yRaw}`
          : yRaw;
      const m = ymd[2].padStart(2, "0");
      const d = ymd[3].padStart(2, "0");
      parsedDate = `${y}-${m}-${d}`;
      setBirthDate(parsedDate);
      setLifeFeedback(null);
    }
    if (tm) {
      let hh = Number(tm[2]);
      const mer = tm[1];
      if ((mer === "오후" || mer === "저녁" || mer === "밤") && hh < 12) hh += 12;
      if (mer === "새벽" && hh === 12) hh = 0;
      if (hh >= 0 && hh <= 23) setBirthTime(`${String(hh).padStart(2, "0")}:00`);
    }
    if (ageM) {
      setTargetMode("age");
      setTargetAge(Math.max(1, Math.min(130, Number(ageM[1]))));
    }
    setLifeVoiceNote(
      parsedDate
        ? `인식 완료: ${parsedDate} (“${spoken}”)`
        : `인식된 문장: “${spoken}” — 날짜가 안 잡히면 위 달력 칸에서 직접 골라 주세요.`,
    );
  });

  // 입력값 안내 및 즉시 확인 버튼 처리
  const handleCheckLife = () => {
    if (!birthDate) {
      setLifeFeedback("먼저 '생년월일' 칸에 연도·월·일을 모두 선택하거나 입력해 주세요.");
      return;
    }
    if (targetMode === "date" && !targetDate) {
      setLifeFeedback("'기억하고 싶은 목표일' 날짜를 선택해 주세요.");
      return;
    }
    if (!lifeResult) {
      setLifeFeedback("생년월일은 오늘 이전, 목표일(또는 희망 나이)은 생년월일 이후여야 계산됩니다.");
      return;
    }
    setLifeFeedback(null);
  };

  const handleSetNow = () => {
    const now = new Date();
    const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
    setRefDateStr(getKstDateString(now));
    setRefTimeStr(kst.toISOString().slice(11, 16));
  };

  const handleResetDefault = () => {
    setLocation(DEFAULT_LOCATION);
    setRefDateStr(initialDateStr);
    setRefTimeStr("05:00");
    setLocationInput("");
    setLocationStatus("기본 기준(성남시 야탑동 · 새벽 05:00)으로 돌아왔습니다.");
  };

  return (
    <div className="space-y-3">
      {/* 공통 기준 바: 지역(야탑동) · 시간(새벽 05:00) + 변경(입력/음성) */}
      <section
        aria-label="오늘의 하루 노트 기준 지역 및 시간"
        className="rounded-2xl border border-[#DCC9B4] bg-[#FBF7F2] px-4 py-3 shadow-[0_2px_10px_-6px_rgba(130,92,58,0.12)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm">
            <span className="inline-flex items-center rounded-full bg-[#EFE5D8] px-2.5 py-0.5 text-[11px] font-bold text-[#5C4028]">
              📍 {location.label}
            </span>
            <span className="font-bold text-[#4E3520] tabular-nums">
              {refDateStr.replaceAll("-", ".")} · {refTimeStr} 기준
            </span>
            <span className="text-[11px] text-[#7A5E45]">
              (기본: 매일 새벽 05:00 자동 업데이트)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSetNow}
              className="rounded-full border border-[#DCC9B4] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5C4028] transition-colors hover:bg-[#EFE5D8]"
            >
              지금 시각
            </button>
            <button
              type="button"
              onClick={() => setShowLocationForm((prev) => !prev)}
              aria-expanded={showLocationForm}
              className="rounded-full bg-[#9E7855] px-3 py-1 text-[11px] font-bold text-white transition-colors hover:bg-[#846243]"
            >
              {showLocationForm ? "변경 창 닫기 ▴" : "다른 지역·시간 ▾"}
            </button>
          </div>
        </div>

        {showLocationForm && (
          <div className="mt-3 space-y-2 border-t border-[#E6D7C6] pt-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void applyLocationQuery(locationInput);
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="지역 입력 (예: 부산, 강릉, 제주, 판교, 파리)"
                aria-label="조회할 지역 입력"
                className="min-w-[180px] flex-1 rounded-lg border border-[#DCC9B4] bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#9E7855] focus:outline-none"
              />
              <MicButton
                active={locationVoice.listening}
                onClick={locationVoice.toggle}
                label="지역과 시간 말로 입력하기"
              />
              <input
                type="date"
                value={refDateStr}
                onChange={(e) => setRefDateStr(e.target.value)}
                aria-label="기준 날짜"
                className="rounded-lg border border-[#DCC9B4] bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#9E7855] focus:outline-none"
              />
              <input
                type="time"
                value={refTimeStr}
                onChange={(e) => setRefTimeStr(e.target.value)}
                aria-label="기준 시간"
                className="rounded-lg border border-[#DCC9B4] bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#9E7855] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#5C4028] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#46301D]"
              >
                조회
              </button>
              <button
                type="button"
                onClick={() => setRefTimeStr("21:00")}
                className="rounded-lg border border-[#DCC9B4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#5C4028] hover:bg-[#EFE5D8]"
              >
                저녁 21시 하늘
              </button>
              <button
                type="button"
                onClick={handleResetDefault}
                className="rounded-lg border border-[#ECC1D0] bg-gradient-to-r from-[#FDEBF1] to-[#F5CDDB] px-2.5 py-1.5 text-[11px] font-bold text-[#8E3556]"
              >
                기본값 복귀
              </button>
            </form>
            {locationStatus && (
              <p className="text-[11px] font-medium text-[#6E4F35]">
                {locationStatus}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 1) 동·서·남·북 하늘의 별·달 + 해~지구 거리 */}
      <section
        aria-label="오늘의 하늘 별과 달 및 해-지구 거리"
        className="rounded-2xl border border-[#C5D8EA] bg-[#F3F8FD] p-4 shadow-[0_2px_10px_-6px_rgba(25,45,60,0.08)]"
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#3A6EA5]" />
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              1. 오늘의 하늘 (동 · 서 · 남 · 북 별과 달)
            </h2>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#3B5F82] ring-1 ring-inset ring-[#D2E2F0] tabular-nums">
              📍 {contextLabel}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#235688] ring-1 ring-inset ring-[#C5D8EA] tabular-nums">
              식별 가능 {skyReport.visibleCount}개 · 수학 천문 계산
            </span>
            <button
              type="button"
              onClick={() => setShowMagGuide(true)}
              className="shrink-0 rounded-full border border-[#ECC1D0] bg-gradient-to-r from-[#FDEBF1] to-[#F5CDDB] px-2.5 py-0.5 text-[11px] font-bold text-[#8E3556] transition-colors hover:from-[#FADFE8] hover:to-[#F0BCD0]"
            >
              별 밝기 등급 기준표 ?
            </button>
          </div>
        </div>

        {/* 해~지구 거리 + 달~지구 거리 요약 2칸 (2줄 압축) */}
        <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div
            className="rounded-xl border border-[#DCE8F2] bg-white px-3.5 py-1.5 text-xs leading-snug"
            title={`${skyReport.sunEarthAU.toFixed(4)} AU (지구~태양 평균 거리를 1로 둔 단위) · 지구 중심 기준(위치 차이 약 0.004%)`}
          >
            <p className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
              <span className="font-bold text-[#1E4F80]">☀️ 해~지구 거리</span>
              <span className="text-[13px] font-extrabold text-slate-900">
                약 {(skyReport.sunEarthKm / 10000).toLocaleString("ko-KR", { maximumFractionDigits: 0 })}만 km
              </span>
              <span className="text-[11px] font-semibold text-[#235688]">
                (광속 약 {skyReport.sunLightTimeText})
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {skyReport.sunDistanceNote} · 평균 거리의 {(skyReport.sunEarthAU * 100).toFixed(1)}%
            </p>
          </div>
          <div
            className="rounded-xl border border-[#DCE8F2] bg-white px-3.5 py-1.5 text-xs leading-snug"
            title={`약 ${skyReport.moonDistanceKm.toLocaleString("ko-KR")}km (지구~달 평균 거리 384,400km 기준) · ${skyReport.moonDistanceNote} · 지구 중심 기준`}
          >
            <p className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
              <span className="font-bold text-[#1E4F80]">🌙 달~지구 거리</span>
              <span className="text-[13px] font-extrabold text-slate-900">
                약 {(skyReport.moonDistanceKm / 10000).toFixed(1)}만 km
              </span>
              <span className="text-[11px] font-semibold text-[#235688]">
                (광속 약 {skyReport.moonLightTimeText})
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {skyReport.moonPhaseName} · 밝기 {skyReport.moonIllumination}% · {skyReport.moonDirection}
              {skyReport.moonAltitude > 0 ? `(${skyReport.moonAltitude}°)` : ""} · 평균 거리의 {skyReport.moonAvgPercent.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* 동 · 서 · 남 · 북 4방위 그리드 */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(["동", "서", "남", "북"] as const).map((dir) => {
            const list = skyReport.byDirection[dir];
            return (
              <div
                key={dir}
                role="button"
                tabIndex={0}
                onClick={() => setShowMagGuide(true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setShowMagGuide(true);
                  }
                }}
                aria-label={`${dir}쪽 하늘 별 밝기 등급 기준표 보기`}
                title="클릭하면 별 밝기 등급 기준표가 열립니다"
                className="cursor-pointer rounded-xl border border-[#DCE8F2] bg-white px-3 py-2.5 transition-colors hover:border-[#8BB5DB] hover:bg-[#F7FBFF]"
              >
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <p className="text-xs font-extrabold text-[#1E4F80]">
                    {dir}쪽 하늘
                  </p>
                  <span className="text-[10px] font-medium text-[#5A83AB]">
                    등급 기준 ↗
                  </span>
                </div>
                {list.length === 0 ? (
                  <p className="text-[11.5px] text-slate-400">
                    현재 고도 조건에서 뚜렷한 천체가 적습니다.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {list.map((b) => (
                      <li key={b.name} className="leading-snug">
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900">
                            {b.type === "달" ? "🌙" : b.type === "행성" ? "🪐" : "⭐"}{" "}
                            {b.name}
                          </span>
                          <span className="shrink-0 text-[10.5px] font-semibold text-slate-500 tabular-nums">
                            {b.altitude}° · {b.magnitude}등급
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-500">
                          {b.exactDir} · {b.feature}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2) 오늘의 절기 · 날씨 (08시/14시/20시) · 제철 자연 */}
      <section
        aria-label="오늘의 절기 날씨와 제철 자연"
        className="rounded-2xl border border-[#B8DBBD] bg-[#F2F9F3] p-4 shadow-[0_2px_10px_-6px_rgba(74,143,89,0.12)]"
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#4A9459]" />
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              2. 오늘의 절기 · 날씨 · 제철 자연
            </h2>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#346A40] ring-1 ring-inset ring-[#CBE5CF] tabular-nums">
              📍 {contextLabel}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {weatherRefreshing && !weatherLoading && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#4A9459] ring-1 ring-inset ring-[#CBE5CF]">
                🔄 새 날씨 확인 중...
              </span>
            )}
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#276335] ring-1 ring-inset ring-[#C0E1C6] tabular-nums">
              절기: {skyReport.solarTerm} (다음 {skyReport.nextSolarTerm} D-{skyReport.daysToNextTerm})
            </span>
            <button
              type="button"
              onClick={() => {
                const tomorrowStr = shiftDateStr(initialDateStr, 1);
                setRefDateStr(refDateStr === initialDateStr ? tomorrowStr : initialDateStr);
              }}
              className="rounded-full border border-[#A8D5B0] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#276335] transition-colors hover:bg-[#E2F2E5]"
            >
              {refDateStr === initialDateStr ? "내일 날씨 →" : "← 오늘 날씨"}
            </button>
            <button
              type="button"
              onClick={() => setShowSolarTermGuide(true)}
              className="rounded-full border border-[#ECC1D0] bg-gradient-to-r from-[#FDEBF1] to-[#F5CDDB] px-2.5 py-0.5 text-[11px] font-bold text-[#8E3556] transition-colors hover:from-[#FADFE8] hover:to-[#F0BCD0]"
            >
              절기 안내 ?
            </button>
          </div>
        </div>

        {/* 오전 8시 / 오후 2시 / 오후 8시 날씨 */}
        {weatherLoading ? (
          <div className="rounded-xl border border-[#D4E8D7] bg-white px-4 py-4 text-center text-xs text-slate-500">
            {location.label}의 실시간 날씨(08시·14시·20시)를 불러오는 중...
          </div>
        ) : !weather ? (
          <div className="rounded-xl border border-[#E5D4CE] bg-white px-4 py-3 text-xs text-[#8A4435]">
            {weatherError ?? "날씨 정보를 불러올 수 없습니다."}
          </div>
        ) : (
          <div className="space-y-1.5">
            {weatherError && (
              <p className="rounded-lg border border-[#E5D4CE] bg-white px-3 py-1.5 text-[11px] text-[#8A4435]">
                {weatherError} (이전 조회 정보를 그대로 표시합니다.)
              </p>
            )}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {weather.slots.map((slot) => {
                const slotHour =
                  slot.label === "오전 8시" ? 8 : slot.label === "오후 2시" ? 14 : 20;
                const refHour = Number(refTimeStr.slice(0, 2));
                const isPastSlot =
                  weatherEntry?.key === weatherKey &&
                  Number.isFinite(refHour) &&
                  refHour > slotHour;
                return (
                  <div
                    key={slot.label}
                    className={`flex items-center justify-between rounded-xl border border-[#D4E8D7] bg-white px-3.5 py-2.5 ${
                      isPastSlot ? "opacity-80" : ""
                    }`}
                  >
                    <div>
                      <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#2B6436]">
                        <span>{slot.label}</span>
                        {isPastSlot && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[9.5px] font-semibold text-slate-500">
                            지난 시각
                          </span>
                        )}
                      </p>
                      <p className="text-lg font-extrabold text-slate-900 tabular-nums">
                        {slot.temp}°C{" "}
                        <span className="text-[11px] font-medium text-slate-500">
                          (체감 {slot.feelsLike}°C)
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        강수 {slot.rainProb}% · 바람 {slot.windSpeed}km/h
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block text-2xl leading-none" aria-hidden="true">
                        {slot.icon}
                      </span>
                      <span className="mt-1 block text-[11px] font-semibold text-slate-600">
                        {slot.condition}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 제철 자연: 채소 · 과일 · 꽃 · 향 */}
        <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl border border-[#D4E8D7] bg-white p-3 text-xs sm:grid-cols-4">
          <div>
            <p className="text-[10.5px] font-bold text-[#2B6436]">🥬 제철 채소</p>
            <p className="mt-0.5 font-medium text-slate-800">
              {skyReport.seasonalNature.vegetables}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-bold text-[#2B6436]">🍊 제철 과일</p>
            <p className="mt-0.5 font-medium text-slate-800">
              {skyReport.seasonalNature.fruits}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-bold text-[#2B6436]">🌸 제철 꽃</p>
            <p className="mt-0.5 font-medium text-slate-800">
              {skyReport.seasonalNature.flowers}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-bold text-[#2B6436]">🍃 어울리는 향</p>
            <p className="mt-0.5 font-medium text-slate-800">
              {skyReport.seasonalNature.scents}
            </p>
          </div>
          <p className="col-span-2 border-t border-slate-100 pt-1.5 text-[11.5px] text-slate-600 tabular-nums sm:col-span-4">
            ☀️ 오늘 낮의 길이는 <strong className="text-slate-900">{skyReport.dayLengthToday}</strong>,{" "}
            동지 <strong className="text-slate-800">{skyReport.dayLengthWinterSolstice}</strong>,{" "}
            하지 <strong className="text-slate-800">{skyReport.dayLengthSummerSolstice}</strong>
            {skyReport.isSouthernHemisphere && (
              <span className="ml-1.5 font-semibold text-[#2B6436]">
                (남반구 현지 기준 · 제철은 한국/북반구 참고)
              </span>
            )}
          </p>
        </div>
      </section>

      {/* 3) 아침 · 점심 · 저녁 어울리는 시·음악·미술·소설·음료·명언 */}
      <section
        aria-label="오늘의 아침 점심 저녁 문화 처방"
        className="rounded-2xl border border-[#DCC9B4] bg-[#FBF7F2] p-4 shadow-[0_2px_10px_-6px_rgba(130,92,58,0.12)]"
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#9E7855]" />
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              3. 오늘의 문화 처방 (시 · 음악 · 미술 · 소설 · 음료 · 명언)
            </h2>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#6E4F35] ring-1 ring-inset ring-[#E3D3C1] tabular-nums">
              📍 {contextLabel}
            </span>
          </div>
          <div className="flex items-center gap-1" role="tablist" aria-label="시간대 선택">
            {(
              [
                { key: "morning", label: "🌅 아침" },
                { key: "lunch", label: "☀️ 점심" },
                { key: "evening", label: "🌙 저녁" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={mealTab === t.key}
                onClick={() => setMealTab(t.key)}
                className={`rounded-full px-3 py-1 text-[11.5px] font-bold transition-colors ${
                  mealTab === t.key
                    ? "bg-[#9E7855] text-white"
                    : "border border-[#DCC9B4] bg-white text-[#6E4F35] hover:bg-[#EFE5D8]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mb-2 text-[11.5px] font-medium text-[#6E4F35]">
          {weatherRefreshing && weather
            ? `${cultureContextLine} (🔄 새 날씨 확인 중...)`
            : cultureContextLine}
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {cultureSet[mealTab].map((item) => (
            <article
              key={`${mealTab}-${item.kind}`}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedCulture(item)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedCulture(item);
                }
              }}
              aria-label={`${item.kind} ${item.title} 상세 보기`}
              title="클릭하면 관련 사진과 자세한 설명이 열립니다"
              className="cursor-pointer rounded-xl border border-[#E6D7C6] bg-white px-3.5 py-2 leading-snug transition-colors hover:border-[#C2A07E] hover:bg-[#FFFBF6]"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="shrink-0 rounded-full bg-[#F4EAE0] px-2 py-0.5 text-[10px] font-bold text-[#6E4F35]">
                  {item.kind}
                </span>
                <span className="truncate text-[10.5px] font-medium text-slate-500">
                  {item.creator} · {item.country}
                </span>
              </div>
              <h3 className="mt-1 truncate text-[13px] font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-0.5 truncate text-[11.5px] text-slate-600">
                {item.note}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 4) 출근 · 외출 옷차림 (성별·나이대별 겉옷·상의·하의·소품) 및 챙길 팁 — 연보라 톤 */}
      <section
        aria-label="출근과 외출 옷차림 및 팁"
        className="rounded-2xl border border-[#D8CDF9] bg-[#F8F5FF] p-4 shadow-[0_2px_10px_-6px_rgba(83,56,158,0.10)]"
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#7353BA]" />
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              4. 오늘 출근 · 외출 옷차림 & 챙길 팁
            </h2>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#53389E] ring-1 ring-inset ring-[#DDD3FA] tabular-nums">
              📍 {contextLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {(
              [
                { key: "male", label: "남성" },
                { key: "female", label: "여성" },
              ] as const
            ).map((g) => (
              <button
                key={g.key}
                type="button"
                aria-pressed={outfitGender === g.key}
                onClick={() => setOutfitGender(g.key)}
                className={`rounded-full px-2.5 py-1 font-bold transition-colors ${
                  outfitGender === g.key
                    ? "bg-[#7353BA] text-white"
                    : "border border-[#D8CDF9] bg-white text-[#53389E] hover:bg-[#EFEAFE]"
                }`}
              >
                {g.label}
              </button>
            ))}

            <span className="mx-0.5 hidden h-3.5 w-px bg-[#D8CDF9] sm:inline-block" aria-hidden="true" />

            {(
              [
                { key: "20-30", label: "20~30대" },
                { key: "40-50", label: "40~50대" },
                { key: "60+", label: "60대 이상" },
              ] as const
            ).map((a) => (
              <button
                key={a.key}
                type="button"
                aria-pressed={outfitAgeBand === a.key}
                onClick={() => setOutfitAgeBand(a.key)}
                className={`rounded-full px-2.5 py-1 font-bold transition-colors ${
                  outfitAgeBand === a.key
                    ? "bg-[#53389E] text-white"
                    : "border border-[#D8CDF9] bg-white text-[#53389E] hover:bg-[#EFEAFE]"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {weatherRefreshing && weather && (
            <p className="rounded-xl border border-[#E5DCFA] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#53389E]">
              🔄 {location.label}의 최신 날씨를 백그라운드에서 확인 중입니다. (완료되면 한 번에 바뀝니다.)
            </p>
          )}
          {/* 오늘 날씨에 어울리는 가벼운 분위기 · 참고 색감 한 줄 안내 */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DCFA] bg-[#F1ECFC] px-3.5 py-2 text-[11.5px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                {(
                  [
                    outfitInfo.colors.outer,
                    outfitInfo.colors.top,
                    outfitInfo.colors.bottom,
                    outfitInfo.colors.accessories,
                  ] as const
                ).map((c, idx) => (
                  <span
                    key={`${c.label}-${idx}`}
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </span>
              <span className="font-bold text-[#4B328A]">
                오늘의 추천 분위기: {outfitInfo.moodTitle}
              </span>
            </div>
            <p className="text-[11px] text-[#5F4B91]">
              {outfitInfo.moodNote}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  key: "outer",
                  title: "🧥 겉옷",
                  text: outfitInfo.outer,
                  color: outfitInfo.colors.outer,
                },
                {
                  key: "top",
                  title: "👕 상의",
                  text: outfitInfo.top,
                  color: outfitInfo.colors.top,
                },
                {
                  key: "bottom",
                  title: "👖 하의",
                  text: outfitInfo.bottom,
                  color: outfitInfo.colors.bottom,
                },
                {
                  key: "accessories",
                  title: "🧣 소품 · 신발",
                  text: outfitInfo.accessories,
                  color: outfitInfo.colors.accessories,
                },
              ] as const
            ).map((part) => (
              <div
                key={part.key}
                className="flex flex-col justify-between rounded-xl border border-[#E5DCFA] bg-white px-3.5 py-2 text-xs leading-snug"
              >
                <div>
                  <p className="text-[10.5px] font-bold text-[#53389E]">
                    {part.title}
                  </p>
                  <p className="mt-0.5 font-medium text-slate-800">{part.text}</p>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[#F2EEFC] pt-1.5 text-[11px]">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                    style={{ backgroundColor: part.color.hex }}
                  />
                  <span className="font-semibold text-[#4B328A]">
                    {part.color.label}
                  </span>
                  {part.color.alt && (
                    <span className="text-[10.5px] text-slate-500">
                      ({part.color.alt})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#E5DCFA] bg-white px-3.5 py-2 text-xs leading-relaxed">
            <ul className="space-y-0.5 text-slate-700">
              {outfitInfo.tips.map((tip) => (
                <li key={tip}>✓ {tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5) 나의 날 수 (살아온 날 · 살아갈 날) & 오늘의 기운 — 1번과 동일한 연한 하늘색 톤 */}
      <section
        aria-label="나의 살아온 날과 살아갈 날 및 오늘의 운"
        className="rounded-2xl border border-[#C5D8EA] bg-[#F3F8FD] p-4 shadow-[0_2px_10px_-6px_rgba(25,45,60,0.08)]"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#3A6EA5]" />
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              5. 삶의 여정 & 오늘의 기운
            </h2>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#3B5F82] ring-1 ring-inset ring-[#D2E2F0] tabular-nums">
              📅 {refDateStr.replaceAll("-", ".")} 기준 (지역 무관)
            </span>
          </div>
          <span className="text-[10.5px] font-medium text-slate-500">
            * 별자리·띠·사주(전통 황경 기준) 참고 요약 · 클릭 시 무료 운세 화면으로 이동합니다.
          </span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-2 rounded-xl border border-[#DCE8F2] bg-white p-3 text-xs">
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="life-birth-date" className="block text-[10.5px] font-bold text-slate-600">
                생년월일
              </label>
              <input
                id="life-birth-date"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="mt-0.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#3A6EA5] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="life-birth-time" className="block text-[10.5px] font-bold text-slate-600">
                태어난 시각
              </label>
              <input
                id="life-birth-time"
                type="time"
                value={birthTime}
                onChange={(e) => {
                  setBirthTime(e.target.value);
                  setManualFortuneMode(null);
                }}
                className="mt-0.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#3A6EA5] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="life-target-mode" className="block text-[10.5px] font-bold text-slate-600">
                희망 기준
              </label>
              <select
                id="life-target-mode"
                value={targetMode}
                onChange={(e) => {
                  const next = e.target.value as "age" | "date";
                  setTargetMode(next);
                  if (next === "date" && !targetDate) {
                    setTargetDate("2046-10-08");
                  }
                  setLifeFeedback(null);
                }}
                className="mt-0.5 rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:border-[#3A6EA5] focus:outline-none"
              >
                <option value="age">희망 수명 나이</option>
                <option value="date">목표 날짜 직접 입력</option>
              </select>
            </div>
            {targetMode === "age" ? (
              <div>
                <label htmlFor="life-target-age" className="block text-[10.5px] font-bold text-slate-600">
                  나이(세)
                </label>
                <input
                  id="life-target-age"
                  type="number"
                  min={1}
                  max={130}
                  value={targetAge}
                  onChange={(e) => setTargetAge(Number(e.target.value) || 85)}
                  className="mt-0.5 w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs tabular-nums focus:border-[#3A6EA5] focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label htmlFor="life-target-date" className="block text-[10.5px] font-bold text-slate-600">
                  기억하고 싶은 목표일
                </label>
                <input
                  id="life-target-date"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="mt-0.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#3A6EA5] focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col items-start gap-1 sm:items-end">
            <span className="text-[10.5px] font-medium text-[#235688]">
              🔒 입력값은 서버로 전송되지 않고 내 기기에서만 계산됩니다
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <MicButton
                active={lifeVoice.listening}
                onClick={lifeVoice.toggle}
                label="생년월일시와 희망 나이를 말로 입력하기 (예: 1961년 10월 8일 오전 6시 85세)"
              />
              <button
                type="button"
                onClick={handleCheckLife}
                className="rounded-lg bg-[#235688] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1B446C]"
              >
                결과 보기
              </button>
              <button
                type="button"
                onClick={() => {
                  setBirthDate("1961-10-08");
                  setBirthTime("06:00");
                  setTargetMode("date");
                  setTargetAge(85);
                  setTargetDate("2046-10-08");
                  setManualFortuneMode(null);
                  setLifeFeedback(null);
                }}
                className="rounded-lg border border-[#C5D8EA] bg-[#F3F8FD] px-2.5 py-1.5 text-[11px] font-semibold text-[#1E4F80] hover:bg-[#E7F1FA]"
              >
                예시 체험
              </button>
            </div>
          </div>

          {lifeVoiceNote && (
            <p className="w-full text-[11px] text-[#235688]">{lifeVoiceNote}</p>
          )}
          {lifeFeedback && (
            <p className="w-full text-[11px] font-semibold text-red-600">
              {lifeFeedback}
            </p>
          )}
        </div>

        {!lifeResult ? (
          <p className="mt-2.5 text-xs text-slate-500">
            생년월일을 입력하시거나 <strong>“1961년 10월 8일 오전 6시 85세”</strong>처럼 말씀해 주시면, 오늘까지 <strong>살아온 날 수</strong>와 앞으로 <strong>살아갈 날 수</strong>, 오늘의 기운을 바로 보여드립니다.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {/* 지금까지 살아온 날 — 연한 회색톤, 2줄, 우측 상단 비율% */}
              <div className="rounded-xl border border-slate-300 bg-slate-100/90 px-3.5 py-2.5 leading-snug">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-slate-600">
                    지금까지 살아온 날
                  </p>
                  <span className="rounded-full bg-slate-200/90 px-2 py-0.5 text-[11px] font-extrabold text-slate-700 tabular-nums">
                    {lifeResult.progressPercent}%
                  </span>
                </div>
                <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 tabular-nums">
                  <span className="text-xl font-extrabold text-slate-900">
                    {lifeResult.livedDays.toLocaleString("ko-KR")}일
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {lifeResult.livedYmdText}
                  </span>
                </p>
              </div>

              {/* 앞으로 살아갈 날 — 밝은 연두색톤, 2줄, 우측 상단 비율% */}
              <div className="rounded-xl border border-[#B8DBBD] bg-[#EEF7EF] px-3.5 py-2.5 leading-snug">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#276335]">
                    앞으로 살아갈 날
                  </p>
                  <span className="rounded-full bg-[#D7EEDA] px-2 py-0.5 text-[11px] font-extrabold text-[#1F5A2D] tabular-nums">
                    {lifeResult.remainingPercent}%
                  </span>
                </div>
                <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 tabular-nums">
                  <span className="text-xl font-extrabold text-[#1F5A2D]">
                    {lifeResult.remainingDays.toLocaleString("ko-KR")}일
                  </span>
                  <span className="text-xs font-semibold text-[#2E6E3B]">
                    {lifeResult.remainingYmdText}
                  </span>
                </p>
              </div>

              {/* 별자리 · 띠 · 사주팔자 선택 카드 (2줄 압축) */}
              <div className="flex flex-col justify-between rounded-xl border border-[#C5D8EA] bg-white px-3 py-2 leading-snug">
                <div className="flex items-center justify-between gap-1" role="tablist" aria-label="운세 기준 선택">
                  {(
                    [
                      { key: "zodiac", label: "별자리" },
                      { key: "animal", label: "띠" },
                      { key: "saju", label: "사주팔자" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      role="tab"
                      aria-selected={activeFortuneMode === m.key}
                      onClick={() => setManualFortuneMode(m.key)}
                      className={`flex-1 rounded-md px-1.5 py-1 text-[11px] font-bold transition-colors ${
                        activeFortuneMode === m.key
                          ? "bg-[#235688] text-white"
                          : "bg-[#F0F6FC] text-[#235688] hover:bg-[#E1EEF9]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {fortuneBundle && (
                  <p className="mt-1.5 truncate text-[11px] text-slate-600">
                    <strong className="text-[#1E4F80]">{fortuneBundle.badgeText}</strong>{" "}
                    <span className="text-[10.5px] text-slate-500">
                      {fortuneBundle.subText}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* 건강운 → 관계운 → 금전운 순서 (선택한 별자리/띠/사주팔자 기준 요약 + 실제 무료 운세 링크) */}
            {fortuneBundle && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { label: "💚 오늘의 건강운", ...fortuneBundle.health },
                  { label: "🤝 오늘의 관계운", ...fortuneBundle.relation },
                  { label: "💰 오늘의 금전운", ...fortuneBundle.money },
                ].map((luck) => (
                  <a
                    key={`${fortuneBundle.mode}-${luck.label}`}
                    href={luck.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${luck.linkLabel.replace(" ↗", "")} 바로 열기`}
                    className="block cursor-pointer rounded-xl border border-[#DCE8F2] bg-white px-3.5 py-2.5 transition-colors hover:border-[#8BB5DB] hover:bg-[#F7FBFF]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{luck.label}</span>
                      <span className="shrink-0 text-xs font-extrabold text-[#1E4F80] tabular-nums">
                        {luck.score}점
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-snug text-slate-600">
                      {luck.message}
                    </p>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 별 · 행성 밝기 등급 기준표 팝업창 */}
      {showMagGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mag-guide-title"
          onClick={() => setShowMagGuide(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#C5D8EA] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="mag-guide-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  ⭐ 별 · 행성 밝기 등급 기준표
                </h3>
                <p className="mt-0.5 text-[11.5px] text-slate-500">
                  우리가 밤하늘에서 눈으로 느끼는 밝기(겉보기 등급) 기준입니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMagGuide(false)}
                aria-label="기준표 창 닫기"
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-[#DCE8F2] bg-[#F3F8FD] px-3.5 py-2 text-xs font-medium text-[#1E4F80]">
              핵심 규칙: <strong>숫자가 작을수록(마이너스 − 일수록) 더 밝습니다.</strong>
              <br />
              등급이 1 낮아지면 실제로는 약 <strong>2.5배</strong> 더 밝게 보입니다.
            </div>

            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-bold text-slate-600">
                    <th className="px-3 py-2">등급</th>
                    <th className="px-3 py-2">대표 천체</th>
                    <th className="px-3 py-2">어느 정도 밝은가요?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    { mag: "-26.7", ex: "태양", desc: "맨눈 직시 금지 · 낮의 빛" },
                    { mag: "-12.6", ex: "보름달", desc: "밤하늘에서 가장 밝게 빛남" },
                    { mag: "-4 안팎", ex: "금성(샛별)", desc: "새벽·초저녁 가장 눈부신 행성" },
                    { mag: "-2 ~ -0.5", ex: "목성 · 시리우스", desc: "도심에서도 아주 또렷한 최상급" },
                    { mag: "0 ~ 1", ex: "1등성 (베가·카펠라 등)", desc: "성남·서울 도심에서도 잘 보임" },
                    { mag: "2", ex: "북극성 등", desc: "맑은 날 도심 공원·외곽에서 보임" },
                    { mag: "3 ~ 4", ex: "보통 별", desc: "불빛 적은 교외·시골에서 잘 보임" },
                    { mag: "5 ~ 6", ex: "맨눈의 한계", desc: "아주 캄캄한 산·바닷가에서만 보임" },
                  ].map((row) => (
                    <tr key={row.mag} className="hover:bg-[#F7FBFF]">
                      <td className="whitespace-nowrap px-3 py-1.5 font-bold text-[#1E4F80] tabular-nums">
                        {row.mag}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 font-semibold text-slate-800">
                        {row.ex}
                      </td>
                      <td className="px-3 py-1.5 text-slate-600">{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
              💡 카드의 <strong className="text-slate-800">31° · 1.2등급</strong> 은{" "}
              <strong>지평선 위 31° 높이</strong>에 떠 있고,{" "}
              <strong>밝기가 1.2등급</strong>이라는 뜻입니다.{" "}
              (0°는 지평선 근처, 90°는 머리 바로 꼭대기!)
            </p>

            <div className="mt-3.5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowMagGuide(false)}
                className="rounded-lg bg-[#235688] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#1B446C]"
              >
                확인 · 닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 글로벌 24절기(태양의 길) 안내 팝업창 — 북반구 · 남반구 동시 직관 비교 */}
      {showSolarTermGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="solar-term-guide-title"
          onClick={() => setShowSolarTermGuide(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#B8DBBD] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="solar-term-guide-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  🌍 24절기 안내 (세계 공통 · 태양의 길)
                </h3>
                <p className="mt-0.5 text-[11.5px] text-slate-500">
                  태양의 위치(황도 360°)를 15°씩 나눈 양력 기준입니다. 각도는 전 세계가 같고, 계절만 북반구·남반구가 서로 반대입니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSolarTermGuide(false)}
                aria-label="절기 안내 창 닫기"
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            {/* 현재 태양 황경 + 북반구/남반구 실시간 2칸 비교 */}
            {(() => {
              const koSeason = (s: "spring" | "summer" | "autumn" | "winter") =>
                s === "spring" ? "봄" : s === "summer" ? "여름" : s === "autumn" ? "가을" : "겨울";
              const currentSouth = skyReport.isSouthernHemisphere
                ? skyReport.seasonKey
                : skyReport.seasonKey === "spring"
                  ? "autumn"
                  : skyReport.seasonKey === "autumn"
                    ? "spring"
                    : skyReport.seasonKey === "summer"
                      ? "winter"
                      : "summer";
              const currentNorth = skyReport.isSouthernHemisphere
                ? skyReport.seasonKey === "spring"
                  ? "autumn"
                  : skyReport.seasonKey === "autumn"
                    ? "spring"
                    : skyReport.seasonKey === "summer"
                      ? "winter"
                      : "summer"
                : skyReport.seasonKey;
              const isNorthSelected = !skyReport.isSouthernHemisphere;

              return (
                <div className="mt-3 space-y-2">
                  <div className="rounded-xl border border-[#C8E4CD] bg-[#F2F9F3] px-3.5 py-2 text-xs text-[#21592D]">
                    <strong>현재 태양의 위치 (세계 공통):</strong> 황경{" "}
                    <strong className="tabular-nums">{skyReport.sunLongitudeDeg.toFixed(1)}°</strong> ·{" "}
                    전통 절기 <strong>{skyReport.solarTerm}</strong>{" "}
                    <span className="tabular-nums">
                      (다음 {skyReport.nextSolarTerm}까지 D-{skyReport.daysToNextTerm})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                        isNorthSelected
                          ? "border-[#4A9459] bg-[#ECF7EE] ring-1 ring-[#4A9459]/30"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-slate-900">
                          🌍 북반구 <span className="font-normal text-slate-500">(한국·유럽·북미)</span>
                        </p>
                        {isNorthSelected && (
                          <span className="shrink-0 rounded-full bg-[#2E6E3B] px-2 py-0.5 text-[10px] font-bold text-white">
                            📍 현재 선택
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11.5px] text-slate-700">
                        지금 현지 계절: <strong className="text-[#21592D]">{koSeason(currentNorth)}</strong>
                        {currentNorth === "winter"
                          ? " · 밤이 긴 시기 (동지 이후 낮이 조금씩 길어짐)"
                          : currentNorth === "summer"
                            ? " · 낮이 긴 시기 (하지 이후 밤이 조금씩 길어짐)"
                            : " · 낮과 밤의 길이가 비슷하게 바뀌는 시기"}
                      </p>
                    </div>

                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                        !isNorthSelected
                          ? "border-[#3A7BB0] bg-[#ECF5FC] ring-1 ring-[#3A7BB0]/30"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-slate-900">
                          🌏 남반구 <span className="font-normal text-slate-500">(호주·뉴질랜드·남미)</span>
                        </p>
                        {!isNorthSelected && (
                          <span className="shrink-0 rounded-full bg-[#235688] px-2 py-0.5 text-[10px] font-bold text-white">
                            📍 현재 선택
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11.5px] text-slate-700">
                        지금 현지 계절: <strong className="text-[#1E4F80]">{koSeason(currentSouth)}</strong>
                        {currentSouth === "winter"
                          ? " · 밤이 긴 시기 (북반구 하지 때 남반구는 동지)"
                          : currentSouth === "summer"
                            ? " · 낮이 긴 시기 (북반구 동지 때 남반구는 하지)"
                            : " · 낮과 밤의 길이가 비슷하게 바뀌는 시기"}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 4대 기준점 — 북반구 · 남반구 과학적으로 정확한 대칭 표 */}
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-[11.5px]">
                <thead>
                  <tr className="bg-slate-50 text-[10.5px] font-bold text-slate-600">
                    <th className="px-2.5 py-2">태양 황경</th>
                    <th className="px-2.5 py-2">🌍 북반구 (전통 절기)</th>
                    <th className="px-2.5 py-2">🌏 남반구 (실제 계절 · 낮밤)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    {
                      deg: "0°",
                      match: "춘분",
                      north: "춘분 (봄 · 낮≈밤 같음)",
                      south: "추분 해당 (가을 · 낮≈밤 같음)",
                    },
                    {
                      deg: "90°",
                      match: "하지",
                      north: "하지 (여름 · 낮 가장 김)",
                      south: "동지 해당 (겨울 · 밤 가장 김)",
                    },
                    {
                      deg: "180°",
                      match: "추분",
                      north: "추분 (가을 · 낮≈밤 같음)",
                      south: "춘분 해당 (봄 · 낮≈밤 같음)",
                    },
                    {
                      deg: "270°",
                      match: "동지",
                      north: "동지 (겨울 · 밤 가장 김)",
                      south: "하지 해당 (여름 · 낮 가장 김)",
                    },
                  ].map((r) => {
                    const activeRow = skyReport.solarTerm === r.match;
                    return (
                      <tr
                        key={r.deg}
                        className={activeRow ? "bg-[#EBF6ED] font-bold" : "bg-white"}
                      >
                        <td className="whitespace-nowrap px-2.5 py-1.5 font-extrabold text-[#21592D] tabular-nums">
                          {r.deg}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-800">{r.north}</td>
                        <td className="px-2.5 py-1.5 text-[#1E4F80]">{r.south}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 24절기 전체 표 — 북반구 · 남반구 · 양력 시기 동시 표시 */}
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                {
                  label: "🌸 북반구 봄  /  🍂 남반구 가을",
                  months: "약 2~4월",
                  items: [
                    ["315°", "입춘"], ["330°", "우수"], ["345°", "경칩"],
                    ["0°", "춘분"], ["15°", "청명"], ["30°", "곡우"],
                  ],
                },
                {
                  label: "☀️ 북반구 여름  /  ❄️ 남반구 겨울",
                  months: "약 5~7월",
                  items: [
                    ["45°", "입하"], ["60°", "소만"], ["75°", "망종"],
                    ["90°", "하지"], ["105°", "소서"], ["120°", "대서"],
                  ],
                },
                {
                  label: "🍂 북반구 가을  /  🌸 남반구 봄",
                  months: "약 8~10월",
                  items: [
                    ["135°", "입추"], ["150°", "처서"], ["165°", "백로"],
                    ["180°", "추분"], ["195°", "한로"], ["210°", "상강"],
                  ],
                },
                {
                  label: "❄️ 북반구 겨울  /  ☀️ 남반구 여름",
                  months: "약 11~1월",
                  items: [
                    ["225°", "입동"], ["240°", "소설"], ["255°", "대설"],
                    ["270°", "동지"], ["285°", "소한"], ["300°", "대한"],
                  ],
                },
              ].map((group) => (
                <div
                  key={group.label}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <p className="text-[11px] font-bold text-[#2B6436]">
                      {group.label}
                    </p>
                    <span className="shrink-0 text-[10px] font-medium text-slate-400">
                      {group.months}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {group.items.map(([deg, name]) => {
                      const isCurrent = skyReport.solarTerm === name;
                      return (
                        <span
                          key={name}
                          className={`rounded-md px-1.5 py-0.5 text-[10.5px] tabular-nums ${
                            isCurrent
                              ? "bg-[#3B8249] font-bold text-white"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {name}{" "}
                          <span className={isCurrent ? "text-white/85" : "text-slate-400"}>
                            {deg}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
              💡 <strong>한눈에 기억하기:</strong> 태양이 각도(15° 간격)를 지나는 순간은 지구 전체가 똑같지만,{" "}
              ‘동지·입춘’ 같은 전통 이름과 2번 카드의 <strong>제철 채소·과일</strong>은 북반구 온대 기후 기준입니다.{" "}
              남반구 도시(예: 시드니·오클랜드)를 조회하면 <strong>현지 실제 계절은 정반대</strong>로 흐르며,
              우리 사이트의 <strong>3번 문화 처방과 4번 옷차림</strong>은 현지 계절·날씨에 맞춰 자동으로 안내합니다.
            </p>

            <div className="mt-3.5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSolarTermGuide(false)}
                className="rounded-lg bg-[#2E6E3B] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#24592F]"
              >
                확인 · 닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 오늘의 문화 처방 상세 팝업창 (관련 사진 · 상세 설명 · 감상/검색 링크) */}
      {selectedCulture && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="culture-detail-title"
          onClick={() => setSelectedCulture(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DCC9B4] bg-[#FFFDF9] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#F4EAE0] px-2.5 py-0.5 text-[11px] font-bold text-[#6E4F35]">
                    {selectedCulture.kind}
                  </span>
                  <span className="text-[11.5px] font-medium text-slate-500">
                    {selectedCulture.creator} · {selectedCulture.country}
                  </span>
                </div>
                <h3
                  id="culture-detail-title"
                  className="mt-1.5 text-base font-extrabold leading-snug text-slate-900 sm:text-lg"
                >
                  <a
                    href={selectedCulturePrimaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="클릭하면 새 창에서 바로 열립니다"
                    className="inline-flex items-baseline gap-1 hover:text-[#7A5432] hover:underline"
                  >
                    <span>{selectedCulture.title}</span>
                    <span className="text-xs font-bold text-[#9E7855]">↗</span>
                  </a>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCulture(null)}
                aria-label="상세 창 닫기"
                className="shrink-0 rounded-lg border border-[#E6D7C6] bg-white px-2 py-1 text-xs font-bold text-[#6E4F35] hover:bg-[#F7F1E9]"
              >
                ✕
              </button>
            </div>

            {/* 관련 사진 (위키백과 저작권 안전 썸네일) */}
            {cultureWikiLoading ? (
              <div className="mt-3 flex h-40 items-center justify-center rounded-xl border border-[#EFE5D8] bg-[#FBF7F2] text-xs text-[#7A5E45]">
                관련 사진과 자세한 설명을 찾는 중입니다...
              </div>
            ) : (
              activeCultureWiki?.thumbnailUrl &&
              cultureImgFailedKey !== selectedCultureKey && (
                <a
                  href={selectedCultureImageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="클릭하면 새 창에서 사진·원문을 바로 볼 수 있습니다"
                  className="mt-3 block overflow-hidden rounded-xl border border-[#E6D7C6] bg-[#F7F1E9] transition-colors hover:border-[#B9946E]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeCultureWiki.thumbnailUrl}
                    alt={activeCultureWiki.title || selectedCulture.title}
                    referrerPolicy="no-referrer"
                    onError={() => setCultureImgFailedKey(selectedCultureKey)}
                    className="max-h-64 w-full object-contain transition-transform hover:scale-[1.01]"
                  />
                  <p className="border-t border-[#EFE5D8] bg-[#FBF7F2] px-3 py-1 text-right text-[10px] text-slate-500">
                    출처: 위키백과 ({activeCultureWiki.title}) · 클릭 시 새 창으로 열기 ↗
                  </p>
                </a>
              )
            )}

            {/* 한 줄 핵심 소개 */}
            <p className="mt-3 rounded-xl border border-[#EFE5D8] bg-[#FBF7F2] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#4E3520]">
              {selectedCulture.note}
            </p>

            {/* 위키백과 상세 설명 */}
            {!cultureWikiLoading && activeCultureWiki?.extract && (
              <div className="mt-2.5 rounded-xl border border-slate-100 bg-white px-3.5 py-2.5">
                <p className="mb-1 text-[10.5px] font-bold text-[#6E4F35]">
                  📖 좀 더 알아보기 ({activeCultureWiki.title})
                </p>
                <p className="text-xs leading-relaxed text-slate-700">
                  {activeCultureWiki.extract}
                </p>
              </div>
            )}

            {/* 감상 / 즐기는 팁 */}
            <p className="mt-2.5 rounded-lg bg-[#F7F1E9]/70 px-3 py-2 text-[11.5px] leading-relaxed text-[#5C4028]">
              💡 <strong>이렇게 즐겨 보세요:</strong> {getCultureEnjoyTip(selectedCulture)}
            </p>

            {/* 바로가기 링크 & 닫기 */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedCultureLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      link.primary
                        ? "bg-[#9E7855] text-white hover:bg-[#846243]"
                        : "border border-[#DCC9B4] bg-white text-[#5C4028] hover:bg-[#F7F1E9]"
                    }`}
                  >
                    {link.label}
                  </a>
                ))}
                {activeCultureWiki?.pageUrl && (
                  <a
                    href={activeCultureWiki.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-[#DCC9B4] bg-white px-3 py-1.5 text-xs font-bold text-[#5C4028] hover:bg-[#F7F1E9]"
                  >
                    위키백과 원문 ↗
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedCulture(null)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
