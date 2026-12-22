import { NextResponse } from "next/server";
import { checkDatabaseConnection } from "@/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await checkDatabaseConnection();
    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch {
    // No se exponen detalles de conexión ni errores internos.
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
