import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

function safeNextPath(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center px-gutter-md py-gutter-xl sm:py-section">
      <LoginForm nextPath={safeNextPath(params.next)} />
    </main>
  );
}
