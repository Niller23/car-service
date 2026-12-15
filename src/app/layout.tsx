import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Шрифт Inter з підтримкою кирилиці
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "АвтоЖурнал — облік ТО і витрат на авто",
  description: "Сервісна історія, заправки, витрати та нагадування про ТО для вашого автомобіля",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uk" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
