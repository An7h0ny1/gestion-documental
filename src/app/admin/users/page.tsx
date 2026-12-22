import { requirePermission } from "@/modules/auth/permissions";
import { listUsers } from "@/modules/users/service";
import { UsersClient } from "./users-client";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await requirePermission("MANAGE_USERS");
  const users = await listUsers();
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-gutter-md py-gutter-lg sm:px-gutter-lg sm:py-gutter-xl">
      <UsersClient initialUsers={users} />
    </main>
  );
}
