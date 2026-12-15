import { notFound } from "next/navigation";
import { createExpense } from "@/actions/expenses";
import ExpenseForm from "@/components/ExpenseForm";
import { requireUser } from "@/lib/auth";
import { getUserCar } from "@/lib/data";
import { todayISO } from "@/lib/format";

export const metadata = { title: "Нова витрата — АвтоЖурнал" };

export default async function Page({ params }: PageProps<"/cars/[id]/expenses/new">) {
  const { id } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  if (!car) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Нова витрата</h1>
        <p className="text-sm text-muted">
          {car.make} {car.model}
        </p>
      </div>
      <ExpenseForm
        action={createExpense.bind(null, car.id)}
        initial={{ date: todayISO() }}
        submitLabel="Додати витрату"
        cancelHref={`/cars/${car.id}?tab=expenses`}
      />
    </div>
  );
}
