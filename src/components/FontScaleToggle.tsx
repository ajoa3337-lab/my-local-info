"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "ajoa-font-scale";

export default function FontScaleToggle() {
  const [isLarge, setIsLarge] = useState(false);

  // 저장된 글자 크기 설정을 브라우저에서 불러와 부드럽게 적용
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) === "large";
    document.documentElement.dataset.fontScale = saved ? "large" : "normal";
    if (saved) {
      const timer = window.setTimeout(() => setIsLarge(true), 0);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, []);

  const handleToggle = () => {
    const next = !isLarge;
    setIsLarge(next);
    document.documentElement.dataset.fontScale = next ? "large" : "normal";
    window.localStorage.setItem(STORAGE_KEY, next ? "large" : "normal");
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isLarge}
      title={isLarge ? "기본 글자 크기로 돌아가기" : "글자를 크게 보기"}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
        isLarge
          ? "border-[#1C383B] bg-[#1C383B] text-white"
          : "border-white/80 bg-white/75 text-[#1C383B] hover:bg-white"
      }`}
    >
      <span className="text-[11px]">가</span>
      <span className="text-[10px] opacity-60">/</span>
      <span className="text-[13px] leading-none">가+</span>
    </button>
  );
}
