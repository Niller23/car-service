"use client";
// Форма нагадування про ТО: інтервал у км та/або місяцях + коли виконано востаннє
import { useActionState } from "react";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import FormActions from "./FormActions";
import FormField from "./FormField";

type Values = {
  title: string;
  category: string;
  intervalKm: number | null | string;
  intervalMonths: number | null | string;
  lastDoneMileage: number | string;
  lastDoneDate: string;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: Partial<Values>;
  submitLabel: string;
  cancelHref: string;
};

export default function ReminderForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const v = (name: keyof Values) => state?.values?.[name] ?? String(initial[name] ?? "");
  const e = state?.errors;

  return (
    <form action={formAction} className="card grid gap-4 sm:grid-cols-2" noValidate>
      <FormField label="Назва *" name="title" errors={e}>
        <input id="title" name="title" className="input" defaultValue={v("title")} placeholder="Заміна мастила" />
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
      <FormField label="Інтервал, км" name="intervalKm" errors={e} hint="Напр. 10000">
        <input id="intervalKm" name="intervalKm" type="number" inputMode="numeric" className="input" defaultValue={v("intervalKm")} />
      </FormField>
      <FormField label="Інтервал, місяців" name="intervalMonths" errors={e} hint="Напр. 12">
        <input
          id="intervalMonths"
          name="intervalMonths"
          type="number"
          inputMode="numeric"
          className="input"
          defaultValue={v("intervalMonths")}
        />
      </FormField>
      <p className="-mt-2 text-xs text-muted sm:col-span-2">
        Можна вказати обидва інтервали — тоді нагадування спрацює за тим, що настане раніше.
      </p>
      <FormField label="Востаннє виконано — пробіг, км *" name="lastDoneMileage" errors={e}>
        <input
          id="lastDoneMileage"
          name="lastDoneMileage"
          type="number"
          inputMode="numeric"
          className="input"
          defaultValue={v("lastDoneMileage")}
        />
      </FormField>
      <FormField label="Востаннє виконано — дата *" name="lastDoneDate" errors={e}>
        <input id="lastDoneDate" name="lastDoneDate" type="date" className="input" defaultValue={v("lastDoneDate")} />
      </FormField>
      <FormActions message={state?.message} pending={pending} submitLabel={submitLabel} cancelHref={cancelHref} />
    </form>
  );
}
