/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: "https://ajoa.pages.dev",
  outDir: "out",
  generateRobotsTxt: true,
  generateIndexSitemap: false,
  trailingSlash: true,
  changefreq: "daily",
  priority: 0.7,
  robotsTxtOptions: {
    policies: [
      {
        userAgent: "*",
        allow: "/",
      },
    ],
  },
};
