import { DemoButton, LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Вхід — АвтоЖурнал" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Вхід</h1>
      <p className="mb-5 text-sm text-muted">Раді бачити знову!</p>
      <LoginForm />
      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />або<span className="h-px flex-1 bg-line" />
      </div>
      <DemoButton />
      <p className="mt-2 text-center text-xs text-muted">Демо-акаунт з тестовими даними за рік</p>
    </>
  );
}
