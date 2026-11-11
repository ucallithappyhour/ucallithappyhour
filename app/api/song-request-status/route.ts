import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://xrrowiwkhbfvvnsepgjk.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    const token = authorization?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return NextResponse.json({ error: "Please log in to manage requests." }, { status: 401 });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user?.email) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

    const body = await request.json();
    const { ids, status } = body;

    if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500
      || !ids.every(id => (typeof id === "string" && id.length > 0) || (Number.isSafeInteger(id) && id > 0))
      || !["played", "skipped", "reviewed", "added_to_playlist"].includes(status)) {
      return NextResponse.json(
        { error: "Missing ids or status." },
        { status: 400 }
      );
    }

    const { data: artists, error: artistError } = await supabase.from("artists")
      .select("artist_slug").eq("owner_email", user.email);
    if (artistError) return NextResponse.json({ error: "Could not verify artist access." }, { status: 500 });
    const slugs = (artists || []).map(artist => artist.artist_slug);
    if (!slugs.length) return NextResponse.json({ error: "No artist profile is linked to this login." }, { status: 403 });
    const uniqueIds = [...new Set(ids)];
    const { data: requests, error: lookupError } = await supabase.from("song_requests")
      .select("id, artist_slug").in("id", uniqueIds);
    if (lookupError) return NextResponse.json({ error: "Could not verify requests." }, { status: 500 });
    if (!requests || requests.length !== uniqueIds.length || requests.some(item => !slugs.includes(item.artist_slug))) {
      return NextResponse.json({ error: "You can only manage your own artist's requests." }, { status: 403 });
    }

    const { error } = await supabase
      .from("song_requests")
      .update({ status })
      .in("id", uniqueIds)
      .in("artist_slug", slugs);

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}