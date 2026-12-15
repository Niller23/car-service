import Link from "next/link";
import Logo from "@/components/Logo";
import { DemoButton } from "@/components/AuthForms";

// Публічна головна сторінка: короткий опис сервісу і кнопки входу
const features = [
  { title: "Сервісна історія", text: "Усі ТО і ремонти з датою, пробігом, СТО та вартістю." },
  { title: "Заправки і витрата", text: "Автоматичний розрахунок середньої витрати л/100 км." },
  { title: "Нагадування про ТО", text: "Наступна заміна мастила чи техогляд — за км або місяцями." },
  { title: "Аналітика витрат", text: "Діаграми по категоріях і місяцях, вартість 1 км пробігу." },
];

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <Logo />
        <Link href="/login" className="btn-ghost">Увійти</Link>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 md:py-20">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold leading-tight md:text-5xl">
            Облік ТО і витрат на автомобіль <span className="text-accent">в одному місці</span>
          </h1>
          <p className="mt-4 text-muted md:text-lg">
            Ведіть сервісну історію, записуйте заправки, контролюйте витрати на утримання авто
            і не пропускайте планове обслуговування.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className="btn-primary px-6 py-3">Почати безкоштовно</Link>
            <div className="sm:w-56">
              <DemoButton />
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="card">
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-muted">
        Курсова робота · ЛНУ ім. Івана Франка · 2026
      </footer>
    </div>
  );
}
