import { desc } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { auditEvent } from "@/db/schema/security";
import { sanitizeAuditValue } from "@/modules/audit/record";
import { errorResponse, requirePermission } from "@/modules/auth/permissions";

export const dynamic = "force-dynamic";

/** Solo Admin puede consultar auditoría; los valores se devuelven enmascarados. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    await requirePermission("VIEW_AUDIT", request.headers);
    const events = await getDb()
      .select({
        id: auditEvent.id,
        userId: auditEvent.userId,
        operation: auditEvent.operation,
        entity: auditEvent.entity,
        entityId: auditEvent.entityId,
        occurredAt: auditEvent.occurredAt,
        detail: auditEvent.detail,
        previousValues: auditEvent.previousValues,
      })
      .from(auditEvent)
      .orderBy(desc(auditEvent.occurredAt))
      .limit(100);

    return NextResponse.json(
      {
        events: events.map((event) => ({
          ...event,
          detail: sanitizeAuditValue(event.detail) ?? {},
          previousValues: sanitizeAuditValue(event.previousValues) ?? {},
        })),
      },
      { status: 200 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
