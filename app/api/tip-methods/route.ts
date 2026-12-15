import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { publicTips } from "../../../lib/tipMethods";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("artist");
  if (!slug || !/^[a-z0-9-]{1,150}$/i.test(slug)) {
    return NextResponse.json({ methods: [] }, { status: 400, headers });
  }

  // Keep the dashboard tables private. Return only usable choices for this artist.
  const [profile, payments] = await Promise.all([
    supabaseAdmin.from("artists").select("tip_type, tip_link")
      .eq("artist_slug", slug).eq("is_active", true).maybeSingle(),
    supabaseAdmin.from("artist_payment_methods")
      .select("payment_type, payment_link, button_text, is_active")
      .eq("artist_slug", slug).order("sort_order").order("id")
  ]);

  if (profile.error || payments.error) {
    return NextResponse.json({ methods: [] }, { status: 503, headers });
  }
  const methods = profile.data ? publicTips(profile.data, payments.data) : [];
  return NextResponse.json({ methods }, { headers });
}
