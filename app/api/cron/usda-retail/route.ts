import { NextResponse } from "next/server";
import { ingestUsdaRetail } from "@/lib/ingest/usda";
import { authorizeCronRequest } from "@/lib/security/cron";

export async function GET(req: Request) {
  const auth = authorizeCronRequest(req);
  if (!auth.ok) {
    console.warn(auth.logMessage);
    return NextResponse.json({ error: auth.responseError }, { status: auth.status });
  }

  try {
    const result = await ingestUsdaRetail();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
