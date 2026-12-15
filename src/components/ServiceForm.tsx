"use client";
// Форма запису ТО / ремонту (створення і редагування)
import { useActionState } from "react";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import FormActions from "./FormActions";
import FormField from "./FormField";

type Values = {
  date: string;
  mileage: number | string;
  category: string;
  title: string;
  description: string | null;
  serviceStation: string | null;
  cost: string | number;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: Partial<Values>;
  submitLabel: string;
  cancelHref: string;
};

export default function ServiceForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const v = (name: keyof Values) => state?.values?.[name] ?? String(initial[name] ?? "");
  const e = state?.errors;

  return (
    <form action={formAction} className="card grid gap-4 sm:grid-cols-2" noValidate>
      <FormField label="Дата *" name="date" errors={e}>
        <input id="date" name="date" type="date" className="input" defaultValue={v("date")} />
      </FormField>
      <FormField label="Пробіг, км *" name="mileage" errors={e}>
        <input id="mileage" name="mileage" type="number" inputMode="numeric" className="input" defaultValue={v("mileage")} />
      </FormField>
      <FormField label="Категорія *" name="category" errors={e}>
        <select id="category" name="category" className="input" defaultValue={v("category") || "oil"}>
          {Object.entries(SERVICE_CATEGORIES).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Вартість, грн *" name="cost" errors={e}>
        <input id="cost" name="cost" type="number" step="0.01" inputMode="decimal" className="input" defaultValue={v("cost")} />
      </FormField>
      <FormField label="Назва робіт *" name="title" errors={e} className="sm:col-span-2">
        <input id="title" name="title" className="input" defaultValue={v("title")} placeholder="Заміна мастила і масляного фільтра" />
      </FormField>
      <FormField label="СТО" name="serviceStation" errors={e} className="sm:col-span-2">
        <input id="serviceStation" name="serviceStation" className="input" defaultValue={v("serviceStation")} />
      </FormField>
      <FormField label="Опис" name="description" errors={e} className="sm:col-span-2">
        <textarea id="description" name="description" rows={3} className="input" defaultValue={v("description")} />
      </FormField>
      <FormActions message={state?.message} pending={pending} submitLabel={submitLabel} cancelHref={cancelHref} />
    </form>
  );
}
