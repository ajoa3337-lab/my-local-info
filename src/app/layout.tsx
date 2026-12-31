import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = "https://ajoa.pages.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "ajoa 소식통 | 성남시 생활 정보",
  description:
    "성남시·경기도·서울시·전국민의 지원금·혜택 정보와 교육·신청 소식을 한눈에 확인하는 ajoa 소식통 생활 정보 블로그입니다.",
  alternates: {
    canonical: "/",
  },
  verification: {
    google: "QjheDoW4kVjlm3m-Bh1fB1YeP7jg01LXIWpXtmvpggo",
    other: {
      "naver-site-verification": "da69b38a6124f62839165747a8d1aaa370b3a2e8",
    },
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "ajoa 소식통",
    title: "ajoa 소식통 | 성남시 생활 정보",
    description:
      "성남시·경기도·서울시·전국민의 지원금·혜택 정보와 교육·신청 소식을 한눈에 확인하는 ajoa 소식통 생활 정보 블로그입니다.",
    url: "/",
    images: [
      {
        url: "/og-image.jpg",
        width: 1280,
        height: 720,
        alt: "ajoa 소식통 — 성남 · 경기 · 서울 · 전국민 생활 정보",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ajoa 소식통 | 성남시 생활 정보",
    description:
      "성남시·경기도·서울시·전국민의 지원금·혜택 정보와 교육·신청 소식을 한눈에 확인하는 ajoa 소식통 생활 정보 블로그입니다.",
    images: ["/og-image.jpg"],
  },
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
      <body className="min-h-full bg-[#F5F7F8] text-[#1F2933]">
        {children}
      </body>
    </html>
  );
}
