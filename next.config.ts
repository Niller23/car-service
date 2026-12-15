import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents вимкнено: сторінки персональні (залежать від користувача),
  // тому рендеряться на сервері при кожному запиті — так простіше і зрозуміліше.
  // Заголовки безпеки для всіх відповідей:
  // - X-Frame-Options: сайт не можна вставити в чужий <iframe> (захист від clickjacking)
  // - X-Content-Type-Options: браузер не «вгадує» тип файлу
  // - Referrer-Policy: чужим сайтам не передається повна адреса сторінки
  // - Permissions-Policy: застосунку не потрібні камера, мікрофон і геолокація
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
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

