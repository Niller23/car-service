import { RegisterForm } from "@/components/AuthForms";

export const metadata = { title: "Реєстрація — АвтоЖурнал" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Реєстрація</h1>
      <p className="mb-5 text-sm text-muted">Створіть акаунт, щоб вести історію свого авто</p>
      <RegisterForm />
    </>
  );
}
