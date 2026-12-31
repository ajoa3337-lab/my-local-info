"use client";

import Link from "next/link";
import { useRef, useState } from "react";

export type FeedbackCategory =
  | "지원금·혜택"
  | "행사·축제"
  | "블로그"
  | "화면·기능"
  | "진심 응원글";

export type FeedbackEntry = {
  id: string;
  requestedAt: string;
  category: string;
  content: string;
  status: "대기" | "반영" | "미반영";
  appliedAt: string;
  note: string;
};

// 연결된 Google Forms 제출 주소 & 항목 ID (공개 응답용)
export const GOOGLE_FORM_VIEW_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSfH1bAmiGMoYyMMfT4eOMS0rNAZGULDFa89S3_7BvGdlFCihg/viewform";
const GOOGLE_FORM_RESPONSE_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSfH1bAmiGMoYyMMfT4eOMS0rNAZGULDFa89S3_7BvGdlFCihg/formResponse";
const ENTRY_CATEGORY = "entry.2032218425";
const ENTRY_CONTENT = "entry.1158183221";

// 브라우저 SpeechRecognition 타입 (최소 정의)
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

type WindowWithSpeech = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

// 명백히 개선의견·응원글과 무관한 스팸/광고/욕설/무의미한 입력 1차 검사
function isLikelyRelevantFeedback(
  text: string,
  category: FeedbackCategory,
): boolean {
  const trimmed = text.trim();
  const minLen = category === "진심 응원글" ? 2 : 4;
  if (trimmed.length < minLen) return false;
  if (
    /https?:\/\/|www\.|카톡\s*문의|텔레그램|도박|대출광고|성인|바카라/i.test(
      trimmed,
    )
  ) {
    return false;
  }
  if (/^[ㄱ-ㅎㅏ-ㅣ0-9\s!?.,~^]+$/.test(trimmed)) {
    return false;
  }
  if (/시발|씨발|병신|개새끼|존나|fuck|shit/i.test(trimmed)) {
    return false;
  }
  return true;
}

function MicIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="17" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  );
}

// 화면 표시용 라벨은 "교육·신청"으로 보여주되, 기존 Google 폼 드롭다운 값("행사·축제")과 호환되도록 유지
const CATEGORY_OPTIONS: Array<{ value: FeedbackCategory; label: string }> = [
  { value: "지원금·혜택", label: "지원금·혜택" },
  { value: "행사·축제", label: "교육·신청" },
  { value: "블로그", label: "블로그" },
  { value: "화면·기능", label: "화면·기능" },
  { value: "진심 응원글", label: "진심 응원글" },
];

export default function FeedbackBox({
  onSubmitted,
  hideStatusLink = false,
}: {
  onSubmitted?: () => void;
  hideStatusLink?: boolean;
}) {
  const [category, setCategory] = useState<FeedbackCategory>("지원금·혜택");
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [popupMessage, setPopupMessage] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const handleVoiceInput = () => {
    const win = window as WindowWithSpeech;
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      setPopupMessage(
        "현재 브라우저에서는 음성 입력을 지원하지 않습니다. 크롬(Chrome)이나 엣지(Edge)에서 이용해 주세요.",
      );
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechCtor();
    recognition.lang = "ko-KR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript ?? "";
      if (spoken) {
        setText((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
    };
    recognition.onerror = () => {
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedNotice(null);

    if (!isLikelyRelevantFeedback(text, category)) {
      setPopupMessage(
        "죄송합니다. 개선의견이 아닌 모든 내용은 접수하지 않습니다.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new URLSearchParams();
      formData.append(ENTRY_CATEGORY, category);
      formData.append(ENTRY_CONTENT, text.trim());

      await fetch(GOOGLE_FORM_RESPONSE_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
        body: formData.toString(),
      });

      setText("");
      setSubmittedNotice(
        hideStatusLink
          ? "소중한 의견이 정상적으로 접수되었습니다! 잠시 후 위 목록에 자동으로 표시됩니다."
          : "소중한 의견이 정상적으로 접수되었습니다! 잠시 후 진행 현황에서 확인하실 수 있어요.",
      );
      onSubmitted?.();
    } catch {
      setPopupMessage(
        "접수 중 일시적인 네트워크 오류가 발생했습니다. 잠시 후 다시 시도하거나 오른쪽 '구글 폼 직접 열기'를 이용해 주세요.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section
        aria-labelledby="feedback-heading"
        className="rounded-2xl border border-[#DCE5EA] bg-white p-3.5 shadow-[0_2px_10px_-4px_rgba(15,41,74,0.06)]"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-1 rounded-full bg-[#E57399]" />
            <h2
              id="feedback-heading"
              className="text-sm font-extrabold text-slate-900"
            >
              개선의견(안)
            </h2>
            <span className="hidden text-[11px] text-slate-500 sm:inline">
              타이핑 또는 마이크로 편하게 남겨주세요 (~2.2 화)
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11.5px] font-semibold">
            <a
              href={GOOGLE_FORM_VIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-500 hover:text-slate-800 hover:underline"
            >
              구글 폼 직접 열기 ↗
            </a>
            {!hideStatusLink && (
              <Link href="/feedback" className="text-[#1E608D] hover:underline">
                접수·진행 현황 보기 →
              </Link>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
            aria-label="의견 분류"
            className="shrink-0 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold text-slate-700 focus:border-[#78B987] focus:outline-none"
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="알고싶은 유용한 정보를 입력해 주세요"
              aria-label="개선의견 입력"
              disabled={submitting}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-10 pl-3 text-sm text-slate-800 placeholder:text-slate-400/80 focus:border-[#78B987] focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={handleVoiceInput}
              disabled={submitting}
              title={listening ? "음성 인식 중지" : "말로 입력하기"}
              aria-label={listening ? "음성 인식 중지" : "말로 입력하기"}
              className={`absolute top-1/2 right-1.5 -translate-y-1/2 rounded-lg p-1.5 transition-colors ${
                listening
                  ? "bg-red-100 text-red-600"
                  : "text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
              }`}
            >
              <MicIcon className="h-4 w-4" />
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 rounded-xl bg-[#2F6A3B] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#24542E] disabled:opacity-60"
          >
            {submitting ? "접수 중..." : "의견 접수"}
          </button>
        </form>

        {listening && (
          <p className="mt-1.5 text-[11px] font-semibold text-red-600">
            ● 듣고 있습니다... 말씀이 끝나면 자동으로 입력됩니다.
          </p>
        )}
        {submittedNotice && (
          <p className="mt-1.5 text-[11.5px] font-medium text-[#286336]">
            {submittedNotice}
            {!hideStatusLink && (
              <>
                {" "}
                <Link href="/feedback" className="underline underline-offset-2">
                  현황 확인
                </Link>
              </>
            )}
          </p>
        )}
      </section>

      {/* 거절/안내 팝업 모달 */}
      {popupMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="안내 메시지"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <p className="text-sm font-bold leading-relaxed text-slate-900">
              {popupMessage}
            </p>
            <button
              type="button"
              onClick={() => setPopupMessage(null)}
              className="mt-5 w-full rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-900"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
}
