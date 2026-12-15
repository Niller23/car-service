"use client";
// Форми профілю: ім'я і зміна пароля.
// Успішне повідомлення починається з "ok:" — так відрізняємо його від помилки.
import { useActionState } from "react";
import { changePassword, updateProfile } from "@/actions/profile";
import FormField from "./FormField";

function Notice({ message }: { message?: string }) {
  if (!message) return null;
  const ok = message.startsWith("ok:");
  return (
    <p className={`rounded-lg px-3 py-2 text-sm ${ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
      {ok ? `✓ ${message.slice(3)}` : message}
    </p>
  );
}

export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormField label="Ім'я" name="name" errors={state?.errors}>
        <input id="name" name="name" className="input" defaultValue={state?.values?.name ?? name} autoComplete="name" />
      </FormField>
      <Notice message={state?.message} />
      <button className="btn-primary" disabled={pending}>{pending ? "Зберігаємо…" : "Зберегти ім'я"}</button>
    </form>
  );
}

export function PasswordForm({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState(changePassword, undefined);
  const e = state?.errors;
  return (
    // key: після успішної зміни форма очищається (нове значення key → нова форма)
    <form key={state?.message} action={action} className="space-y-4" noValidate>
      {disabled && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Це демо-акаунт — пароль змінити не можна, ним користуються всі відвідувачі.
        </p>
      )}
      <FormField label="Поточний пароль" name="currentPassword" errors={e}>
        <input id="currentPassword" name="currentPassword" type="password" className="input" autoComplete="current-password" disabled={disabled} />
      </FormField>
      <FormField label="Новий пароль" name="newPassword" errors={e} hint="Мінімум 8 символів, літера і цифра">
        <input id="newPassword" name="newPassword" type="password" className="input" autoComplete="new-password" disabled={disabled} />
      </FormField>
      <FormField label="Повторіть новий пароль" name="confirmPassword" errors={e}>
        <input id="confirmPassword" name="confirmPassword" type="password" className="input" autoComplete="new-password" disabled={disabled} />
      </FormField>
      <Notice message={state?.message} />
      <button className="btn-dark" disabled={pending || disabled}>{pending ? "Змінюємо…" : "Змінити пароль"}</button>
    </form>
  );
}
