"use client";
// Кнопка «Видалити» з власним модальним вікном підтвердження (замість стандартного confirm()).
// action — server action, яку викликаємо після підтвердження.
import { useState, useTransition } from "react";

type Props = {
  action: () => Promise<void>;
  title: string;
  text?: string;
  label?: string;
  small?: boolean;
};

export default function ConfirmDelete({ action, title, text, label = "Видалити", small }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={small ? "text-sm text-red-600 hover:underline" : "btn border border-red-200 bg-white text-red-600 hover:bg-red-50"}
      >
        {label}
      </button>

      {open && (
        // Затемнений фон; клік по ньому закриває вікно
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onClick={() => !pending && setOpen(false)}
        >
          <div className="card w-full max-w-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2 className="text-lg font-semibold">{title}</h2>
            {text && <p className="mt-2 text-sm text-muted">{text}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setOpen(false)} disabled={pending}>
                Скасувати
              </button>
              <button
                type="button"
                className="btn bg-red-600 text-white hover:bg-red-700"
                disabled={pending}
                onClick={() => startTransition(() => action())}
              >
                {pending ? "Видаляємо…" : "Так, видалити"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
