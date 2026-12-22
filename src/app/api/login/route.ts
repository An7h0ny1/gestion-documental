import { NextResponse, type NextRequest } from "next/server";
import { signInWithCredentials } from "@/modules/auth/login";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  return signInWithCredentials(body, request.headers);
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ error: "Método no permitido." }, { status: 405 });
}
