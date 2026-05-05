import { NextResponse } from "next/server";
import { ingestCmeSpot } from "@/lib/ingest/cme";
import { authorizeCronRequest } from "@/lib/security/cron";

export async function GET(req: Request) {
  const auth = authorizeCronRequest(req);
  if (!auth.ok) {
    console.warn(auth.logMessage);
    return NextResponse.json({ error: auth.responseError }, { status: auth.status });
  }

  try {
    const result = await ingestCmeSpot();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
