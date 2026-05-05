import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured, supabaseServer } from "@/lib/supabase/server";

const Body = z.object({
  store_id: z.string().min(1),
  cheese_id: z.string().min(1),
  price_usd_lb: z.number().positive().lt(1000),
  notes: z.string().max(500).nullable().optional(),
  photo_url: z.string().url().nullable().optional(),
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = Body.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: "invalid body", detail: String(err) }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    // Dev mode: pretend we accepted it.
    return NextResponse.json({ ok: true, mock: true });
  }

  const sb = await supabaseServer();
  const { data: user } = await sb.auth.getUser();
  if (!user.user) {
    return NextResponse.json({ error: "Sign in to submit" }, { status: 401 });
  }

  const { error } = await sb.from("submissions").insert({
    user_id: user.user.id,
    store_id: parsed.store_id,
    cheese_id: parsed.cheese_id,
    price_usd_lb: parsed.price_usd_lb,
    notes: parsed.notes ?? null,
    photo_url: parsed.photo_url ?? null,
    status: "published",
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
