import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, requirePermission } from "@/modules/auth/permissions";
import { reactivateUser } from "@/modules/users/service";
import { reactivateUserSchema } from "@/modules/users/validation";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requirePermission("MANAGE_USERS", request.headers);
    const { id } = await context.params;
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
    }

    const parsed = reactivateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 },
      );
    }

    const roles = await reactivateUser(userId, parsed.data, actor.userId);
    return NextResponse.json({ roles }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
