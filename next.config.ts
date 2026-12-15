import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents вимкнено: сторінки персональні (залежать від користувача),
  // тому рендеряться на сервері при кожному запиті — так простіше і зрозуміліше.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
