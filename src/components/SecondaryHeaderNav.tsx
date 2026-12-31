import Link from "next/link";
import FontScaleToggle from "@/components/FontScaleToggle";

export default function SecondaryHeaderNav({
  active = "none",
}: {
  active?: "blog" | "none";
}) {
  return (
    <nav
      className="flex flex-wrap items-center gap-1.5"
      aria-label="주요 메뉴 이동"
    >
      <Link
        href="/#benefits"
        className="rounded-full border border-[#B8DBBD] bg-[#EEF7EF] px-2.5 py-1 text-[11px] font-bold text-[#2B6436] transition-colors hover:bg-[#E2F2E4]"
      >
        지원금·혜택
      </Link>
      <Link
        href="/#events"
        className="rounded-full border border-[#B8D7ED] bg-[#ECF5FC] px-2.5 py-1 text-[11px] font-bold text-[#1F5E8A] transition-colors hover:bg-[#DFEFFA]"
      >
        교육·신청
      </Link>
      <Link
        href="/blog"
        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
          active === "blog"
            ? "border-2 border-[#A8825E] bg-[#F7F1E9] text-[#4E3520]"
            : "border border-[#DCC9B4] bg-[#F7F1E9] text-[#6E4F35] hover:bg-[#EFE5D8]"
        }`}
      >
        블로그
      </Link>
      <FontScaleToggle />
    </nav>
  );
}
