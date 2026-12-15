// Вкладка «Інші витрати»
import Link from "next/link";
import { deleteExpense } from "@/actions/expenses";
import ConfirmDelete from "@/components/ConfirmDelete";
import EmptyState from "@/components/EmptyState";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/constants";
import { getExpenses } from "@/lib/data";
import { formatDate, formatMoney } from "@/lib/format";

export default async function ExpensesTab({ userId, carId }: { userId: number; carId: number }) {
  const records = await getExpenses(userId, carId);
  const total = records.reduce((s, r) => s + Number(r.amount), 0);
  const base = `/cars/${carId}/expenses`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Записів: {records.length} · Сума: <span className="font-medium text-ink">{formatMoney(total)}</span>
        </p>
        <Link href={`${base}/new`} className="btn-primary">+ Додати витрату</Link>
      </div>

      {records.length === 0 ? (
        <EmptyState title="Інших витрат ще немає" text="Страховка, податок, мийка, паркування — додайте першу витрату" />
      ) : (
        <>
          <div className="card hidden overflow-x-auto p-0 lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Дата</th>
                  <th className="px-4 py-3 font-medium">Категорія</th>
                  <th className="px-4 py-3 font-medium">Примітка</th>
                  <th className="px-4 py-3 text-right font-medium">Сума</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.date)}</td>
                    <td className="px-4 py-3">{EXPENSE_CATEGORIES[r.category as ExpenseCategory]}</td>
                    <td className="px-4 py-3 text-muted">{r.note ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{formatMoney(r.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link href={`${base}/${r.id}/edit`} className="mr-3 text-sm text-accent hover:underline">Змінити</Link>
                      <ConfirmDelete small action={deleteExpense.bind(null, r.id, carId)} title="Видалити витрату?" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 lg:hidden">
            {records.map((r) => (
              <div key={r.id} className="card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{EXPENSE_CATEGORIES[r.category as ExpenseCategory]}</p>
                    <p className="text-xs text-muted">{formatDate(r.date)}</p>
                  </div>
                  <p className="whitespace-nowrap font-semibold">{formatMoney(r.amount)}</p>
                </div>
                {r.note && <p className="mt-2 text-sm text-muted">{r.note}</p>}
                <div className="mt-3 flex gap-4 border-t border-line pt-3">
                  <Link href={`${base}/${r.id}/edit`} className="text-sm text-accent">Змінити</Link>
                  <ConfirmDelete small action={deleteExpense.bind(null, r.id, carId)} title="Видалити витрату?" />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
