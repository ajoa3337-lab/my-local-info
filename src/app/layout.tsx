import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "우리 동네 소식통 | 성남시 생활 정보",
  description:
    "성남시와 경기도의 행사·축제 소식과 지원금·혜택 정보를 한눈에 확인하는 우리 동네 생활 정보 블로그입니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full scroll-smooth antialiased">
      <head>
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full bg-[#F5F6F8] text-[#222222]">
        {children}
      </body>
    </html>
  );
}
