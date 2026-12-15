import Navbar from "@/components/Navbar";
import { requireUser } from "@/lib/auth";

// Спільний каркас усіх сторінок після входу. requireUser() — серверна перевірка сесії.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <>
      <Navbar userName={user.name} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}
