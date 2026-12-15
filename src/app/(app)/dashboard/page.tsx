import { requireUser } from "@/lib/auth";

export const metadata = { title: "Дашборд — АвтоЖурнал" };

// Тимчасова сторінка: наповнимо на етапі «Дашборд»
export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <div className="card">
      <h1 className="text-xl font-semibold">Вітаємо, {user.name}!</h1>
      <p className="mt-1 text-sm text-muted">Тут буде огляд ваших авто, витрат і нагадувань.</p>
    </div>
  );
}
