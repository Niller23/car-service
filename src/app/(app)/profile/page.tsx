import { NameForm, PasswordForm } from "@/components/ProfileForms";
import { requireUser } from "@/lib/auth";
import { DEMO_EMAIL } from "@/lib/constants";

export const metadata = { title: "Профіль — АвтоЖурнал" };

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Профіль</h1>
        <p className="text-sm text-muted">{user.email}</p>
      </div>
      <section className="card space-y-4">
        <h2 className="font-semibold">Особисті дані</h2>
        <NameForm name={user.name} />
      </section>
      <section className="card space-y-4">
        <h2 className="font-semibold">Зміна пароля</h2>
        <PasswordForm disabled={user.email === DEMO_EMAIL} />
      </section>
    </div>
  );
}
