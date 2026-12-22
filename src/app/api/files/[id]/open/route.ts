import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, requirePermission } from "@/modules/auth/permissions";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    await requirePermission("FILE_OPEN", request.headers);
    return NextResponse.json(
      { error: "La apertura de archivos estará disponible en una fase posterior." },
      { status: 501 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
