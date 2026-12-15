"use client";
// Форма іншої витрати (страховка, податок, мийка…)
import { useActionState } from "react";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import FormActions from "./FormActions";
import FormField from "./FormField";

type Values = { date: string; category: string; amount: string | number; note: string | null };

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: Partial<Values>;
  submitLabel: string;
  cancelHref: string;
};

export default function ExpenseForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const v = (name: keyof Values) => state?.values?.[name] ?? String(initial[name] ?? "");
  const e = state?.errors;

  return (
    <form action={formAction} className="card grid gap-4 sm:grid-cols-2" noValidate>
      <FormField label="Дата *" name="date" errors={e}>
        <input id="date" name="date" type="date" className="input" defaultValue={v("date")} />
      </FormField>
      <FormField label="Категорія *" name="category" errors={e}>
        <select id="category" name="category" className="input" defaultValue={v("category") || "insurance"}>
          {Object.entries(EXPENSE_CATEGORIES).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Сума, грн *" name="amount" errors={e}>
        <input id="amount" name="amount" type="number" step="0.01" inputMode="decimal" className="input" defaultValue={v("amount")} />
      </FormField>
      <FormField label="Примітка" name="note" errors={e}>
        <input id="note" name="note" className="input" defaultValue={v("note")} />
      </FormField>
      <FormActions message={state?.message} pending={pending} submitLabel={submitLabel} cancelHref={cancelHref} />
    </form>
  );
}
