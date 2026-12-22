import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, requirePermission } from "@/modules/auth/permissions";
import { deactivateUser } from "@/modules/users/service";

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
    await deactivateUser(userId, actor.userId);
    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
