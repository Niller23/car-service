import Logo from "@/components/Logo";

// Спільний вигляд сторінок входу і реєстрації: картка по центру
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="mb-6">
        <Logo />
      </div>
      <div className="card w-full max-w-sm p-6">{children}</div>
    </main>
  );
}
