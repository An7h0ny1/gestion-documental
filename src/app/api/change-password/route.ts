import { NextResponse, type NextRequest } from "next/server";
import { errorResponse } from "@/modules/auth/permissions";
import { getSessionContext } from "@/modules/auth/session";
import { changeTemporaryPassword } from "@/modules/users/service";
import { changePasswordSchema } from "@/modules/users/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const context = await getSessionContext(request.headers);
    if (!context) {
      return NextResponse.json({ error: "Inicie sesión para continuar." }, { status: 401 });
    }
    if (!context.mustChangePassword) {
      return NextResponse.json({ error: "No se requiere cambiar la contraseña." }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
    }
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 },
      );
    }

    await changeTemporaryPassword(context.userId, parsed.data);
    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
