import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, requirePermission } from "@/modules/auth/permissions";
import { createUser, listUsers } from "@/modules/users/service";
import { createUserSchema } from "@/modules/users/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    await requirePermission("MANAGE_USERS", request.headers);
    const users = await listUsers();
    return NextResponse.json({ users }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    await requirePermission("MANAGE_USERS", request.headers);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Solicitud inválida." },
        { status: 400 },
      );
    }
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 },
      );
    }
    const created = await createUser(parsed.data);
    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
