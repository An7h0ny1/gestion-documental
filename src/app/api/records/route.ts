import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, requirePermission } from "@/modules/auth/permissions";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    await requirePermission("CREATE_EDIT", request.headers);
    return NextResponse.json(
      { error: "El registro documental estará disponible en una fase posterior." },
      { status: 501 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
