import Link from "next/link";

// Низ форми: загальна помилка + кнопки «Скасувати» і «Зберегти»
export default function FormActions({
  message,
  pending,
  submitLabel,
  cancelHref,
}: {
  message?: string;
  pending: boolean;
  submitLabel: string;
  cancelHref: string;
}) {
  return (
    <>
      {message && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{message}</p>}
      <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className="btn-ghost">
          Скасувати
        </Link>
        <button className="btn-primary" disabled={pending}>
          {pending ? "Зберігаємо…" : submitLabel}
        </button>
      </div>
    </>
  );
}
