"use client";
// Форми входу і реєстрації. useActionState викликає server action і повертає помилки для показу.
import Link from "next/link";
import { useActionState } from "react";
import { login, loginDemo, register } from "@/actions/auth";

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="field-error">{errors[0]}</p>;
}

export function DemoButton() {
  const [state, action, pending] = useActionState(loginDemo, undefined);
  return (
    <form action={action}>
      <button className="btn-dark w-full" disabled={pending}>
        {pending ? "Входимо…" : "Увійти як демо"}
      </button>
      {state?.message && <p className="field-error text-center">{state.message}</p>}
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={state?.values?.email} />
        <FieldError errors={state?.errors?.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">Пароль</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" />
        <FieldError errors={state?.errors?.password} />
      </div>
      {state?.message && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.message}</p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Входимо…" : "Увійти"}
      </button>
      <p className="text-center text-sm text-muted">
        Немає акаунта?{" "}
        <Link href="/register" className="font-medium text-accent hover:underline">Зареєструватися</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="name">Ім&apos;я</label>
        <input id="name" name="name" className="input" autoComplete="name" defaultValue={state?.values?.name} />
        <FieldError errors={state?.errors?.name} />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={state?.values?.email} />
        <FieldError errors={state?.errors?.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">Пароль</label>
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" />
        <p className="mt-1 text-xs text-muted">Мінімум 8 символів, літера і цифра</p>
        <FieldError errors={state?.errors?.password} />
      </div>
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Створюємо…" : "Створити акаунт"}
      </button>
      <p className="text-center text-sm text-muted">
        Вже є акаунт?{" "}
        <Link href="/login" className="font-medium text-accent hover:underline">Увійти</Link>
      </p>
    </form>
  );
}
