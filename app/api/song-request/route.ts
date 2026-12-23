import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { upcomingGigOccurrences, isScheduledOccurrence, isTonightOccurrence } from "../../../lib/gigSchedule";

const supabase = createClient(
  "https://xrrowiwkhbfvvnsepgjk.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const MAX_TONIGHT_REQUESTS_PER_GIG = 3;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      song,
      artist,
      artist_slug,
      requester_name,
      dedication,
      request_type,
      gig_id,
      occurrence_date,
      visitor_id
    } = body;

    const resolvedRequestType = request_type || "tonight";
    let resolvedGigId = gig_id ? Number(gig_id) : null;
    let resolvedOccurrenceDate =
      typeof occurrence_date === "string" && occurrence_date.trim()
        ? occurrence_date.trim()
        : null;

    if (!song || !artist || !artist_slug) {
      return NextResponse.json(
        { error: "Missing song, artist, or artist slug." },
        { status: 400 }
      );
    }

    if (!["tonight", "future"].includes(resolvedRequestType)
      || (gig_id != null && (!Number.isSafeInteger(resolvedGigId) || resolvedGigId <= 0))) {
      return NextResponse.json({ error: "Invalid request type or gig." }, { status: 400 });
    }

    // QR/direct links may not contain a gig. Resolve tonight's target on the server.
    if (resolvedRequestType === "tonight" && !resolvedGigId) {
      const { data: gigs, error } = await supabase.from("gigs")
        .select("id, gig_date, start_time, end_time, recurring_type, excluded_dates, allow_requests")
        .eq("artist_slug", artist_slug);
      if (error) return NextResponse.json({ error: "Could not load performances." }, { status: 500 });
      const now = new Date();
      const selected = upcomingGigOccurrences(gigs || [], now, 1)[0];
      if (!selected || !isTonightOccurrence(selected, now)) return NextResponse.json({ error: "No performance is scheduled for tonight. Please suggest a song for a future show." }, { status: 400 });
      resolvedGigId = selected.gig.id;
      resolvedOccurrenceDate = selected.occurrenceDate;
    }

    let validatedGig: any = null;
    if (resolvedGigId) {
      const { data: gig, error } = await supabase.from("gigs")
        .select("id, artist_slug, allow_requests, gig_date, recurring_type, start_time, end_time, excluded_dates")
        .eq("id", resolvedGigId).eq("artist_slug", artist_slug).maybeSingle();
      if (error) return NextResponse.json({ error: "Could not load performance." }, { status: 500 });
      if (!gig) return NextResponse.json({ error: "That performance does not belong to this artist." }, { status: 400 });
      validatedGig = gig;
      if (resolvedOccurrenceDate && !isScheduledOccurrence(gig, resolvedOccurrenceDate)) {
        return NextResponse.json({ error: "That date is not scheduled for this performance." }, { status: 400 });
      }
      if (gig.allow_requests === false) return NextResponse.json({ error: "Requests are disabled for this performance." }, { status: 403 });
      if (resolvedOccurrenceDate) {
        const now = new Date();
        const occurrence = upcomingGigOccurrences([{
          ...gig, gig_date: resolvedOccurrenceDate, recurring_type: "One-Time"
        }], now, 1)[0];
        if (!occurrence) {
          return NextResponse.json({ error: "This performance has ended. Please return to the artist page for the next show." }, { status: 400 });
        }
        if (resolvedRequestType === "tonight" && !isTonightOccurrence(occurrence, now)) {
          return NextResponse.json({ error: "This is a future performance. Please return to the artist page and request songs for that gig." }, { status: 400 });
        }
      }
    }

    /*
     * Any request tied to a specific gig must also identify
     * the exact occurrence of that gig.
     *
     * Example:
     * gig_id = 3
     * occurrence_date = 2026-09-04
     */
    if (resolvedGigId && !resolvedOccurrenceDate) {
      return NextResponse.json(
        { error: "Missing gig occurrence date." },
        { status: 400 }
      );
    }

    /*
     * Validate that the supplied occurrence actually exists
     * and is still active.
     */
    if (resolvedGigId && resolvedOccurrenceDate) {
      let { data: occurrence, error: occurrenceError } = await supabase
        .from("gig_occurrences")
        .select("id, gig_id, occurrence_date, status, archive_at")
        .eq("gig_id", resolvedGigId)
        .eq("occurrence_date", resolvedOccurrenceDate)
        .maybeSingle();

      if (occurrenceError) {
        return NextResponse.json(
          { error: occurrenceError.message },
          { status: 500 }
        );
      }

      if (!occurrence) {
        // The gig may have been added after the original occurrence batch was built.
        // Insert only this validated performance; never overwrite an archived record.
        const { error: createError } = await supabase.from("gig_occurrences").insert({
          gig_id: resolvedGigId,
          occurrence_date: resolvedOccurrenceDate,
          start_time: validatedGig.start_time || null,
          end_time: validatedGig.end_time || null
        });
        // Another simultaneous request may have inserted the same unique occurrence.
        if (createError && createError.code !== "23505") {
          console.error("Could not create gig occurrence", createError);
          return NextResponse.json({ error: "Could not prepare this performance. Please try again." }, { status: 500 });
        }
        const reloaded = await supabase.from("gig_occurrences")
          .select("id, gig_id, occurrence_date, status, archive_at")
          .eq("gig_id", resolvedGigId).eq("occurrence_date", resolvedOccurrenceDate).maybeSingle();
        if (reloaded.error || !reloaded.data) {
          return NextResponse.json({ error: "Could not load this performance. Please try again." }, { status: 500 });
        }
        occurrence = reloaded.data;
      }

      if (
        occurrence.status === "archived" ||
        (occurrence.archive_at &&
          new Date(occurrence.archive_at).getTime() <= Date.now())
      ) {
        return NextResponse.json(
          { error: "Requests for this performance are now closed." },
          { status: 400 }
        );
      }
    }

    /*
     * Enforce the 3-request limit PER PERSON,
     * PER SPECIFIC OCCURRENCE.
     *
     * This means:
     *
     * Screwballs 9/4 = 3 requests
     * Screwballs 9/11 = fresh 3 requests
     */
    if (
      resolvedRequestType === "tonight" &&
      resolvedGigId &&
      resolvedOccurrenceDate &&
      visitor_id
    ) {
      const { count, error: countError } = await supabase
        .from("song_requests")
        .select("id", { count: "exact", head: true })
        .eq("artist_slug", artist_slug)
        .eq("gig_id", resolvedGigId)
        .eq("occurrence_date", resolvedOccurrenceDate)
        .eq("request_type", "tonight")
        .eq("visitor_id", visitor_id);

      if (countError) {
        return NextResponse.json(
          { error: countError.message },
          { status: 500 }
        );
      }

      if ((count || 0) >= MAX_TONIGHT_REQUESTS_PER_GIG) {
        return NextResponse.json(
          {
            error:
              "You've reached the maximum of 3 requests for this performance. Thanks for helping shape tonight's setlist! We hope you'll join us again at the next show. 🎵"
          },
          { status: 429 }
        );
      }
    }

    const { error } = await supabase.from("song_requests").insert({
      song,
      artist,
      artist_slug,
      requester_name,
      dedication,
      status: "pending",
      request_type: resolvedRequestType,
      gig_id: resolvedGigId,
      occurrence_date: resolvedOccurrenceDate,
      visitor_id: visitor_id || null
    });

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Song request API error:", error);

    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}