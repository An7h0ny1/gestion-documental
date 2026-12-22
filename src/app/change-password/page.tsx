import { redirect } from "next/navigation";
import { getSessionContext } from "@/modules/auth/session";
import { ChangePasswordForm } from "./change-password-form";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!session.mustChangePassword) redirect("/");

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-gutter-md py-gutter-xl">
      <section className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg shadow-sm">
        <h1 className="font-headline text-headline-lg font-semibold">
          Cambiar contraseña temporal
        </h1>
        <p className="mt-gutter-sm font-body text-body-md text-light-on-surface-variant">
          Debe crear una contraseña nueva antes de continuar.
        </p>
        <div className="mt-gutter-lg">
          <ChangePasswordForm />
        </div>
      </section>
    </main>
  );
}
