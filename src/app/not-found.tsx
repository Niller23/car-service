import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-5xl font-bold text-accent">404</p>
      <h1 className="mt-2 text-xl font-semibold">Сторінку не знайдено</h1>
      <p className="mt-1 text-sm text-muted">Можливо, запис видалено або у вас немає до нього доступу.</p>
      <Link href="/dashboard" className="btn-primary mt-6">На дашборд</Link>
    </main>
  );
}
