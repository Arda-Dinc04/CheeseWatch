import { NextResponse } from "next/server";
import { ingestOsmStores } from "@/lib/ingest/osm";
import { authorizeCronRequest } from "@/lib/security/cron";

export const maxDuration = 60;

export async function GET(req: Request) {
  const auth = authorizeCronRequest(req);
  if (!auth.ok) {
    console.warn(auth.logMessage);
    return NextResponse.json({ error: auth.responseError }, { status: auth.status });
  }

  try {
    const result = await ingestOsmStores();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
