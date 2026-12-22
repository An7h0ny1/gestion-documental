"use client";

import { useRouter } from "next/navigation";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        const response = await fetch("/api/auth/sign-out", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        if (!response.ok) {
          return;
        }
        router.push("/login");
        router.refresh();
      }}
      className="rounded bg-light-primary px-gutter-md py-gutter-xs font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
    >
      Cerrar sesión
    </button>
  );
}
