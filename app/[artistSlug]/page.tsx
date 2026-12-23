"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import TipButton, { useTipMethods } from "../_components/tip-button";
import { supabase } from "../../lib/supabase";
import { trackAnalyticsEvent } from "../../lib/analytics";
import { upcomingGigOccurrences, isTonightOccurrence } from "../../lib/gigSchedule";

type ArtistProfile = {
  artist_slug: string;
  artist_name: string | null;
  bio: string | null;
  genres: string | null;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  youtube: string | null;
  logo_url?: string | null;
};

type Gig = {
  id: number;
  venue_name: string | null;
  venue_address: string | null;
  gig_date: string | null;
  start_time: string | null;
  end_time: string | null;
  recurring_type: string | null;
  excluded_dates?: string[] | null;
  special_note: string | null;
  allow_requests: boolean | null;
};

function normalizeExternalUrl(url: string | null) {
  if (!url) return "";

  const trimmed = url.trim();

  if (!trimmed) return "";

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

export default function DynamicArtistPage() {
  const params = useParams();
  const artistSlug = String(params.artistSlug || "");
  const methods = useTipMethods(artistSlug);

  const [artist, setArtist] = useState<ArtistProfile | null>(null);
  const [gigs, setGigs] = useState<Gig[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => new Date());

  async function loadArtist() {
    const { data, error } = await supabase
      .from("artists")
      .select("artist_slug, artist_name, bio, genres, website, facebook, instagram, youtube, logo_url")
      .eq("artist_slug", artistSlug)
      .maybeSingle();

    if (!error && data) {
      setArtist(data as ArtistProfile);
    }

    setLoading(false);
  }

  async function loadGigs() {
    const { data, error } = await supabase
      .from("gigs")
      .select("*")
      .eq("artist_slug", artistSlug)
      .order("gig_date", { ascending: true });

    if (!error) {
      setGigs(data || []);
    }
  }

  function formatTime(time: string | null) {
    if (!time) return "";

    const [hours, minutes] = time.split(":");
    const hour = Number(hours);

    return new Date(2000, 0, 1, hour, Number(minutes)).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function formatGigTime(start: string | null, end: string | null) {
    if (!start && !end) return "Time TBD";
    if (start && !end) return formatTime(start);
    if (!start && end) return formatTime(end);

    return `${formatTime(start)} - ${formatTime(end)}`;
  }

  function formatGigDateForDisplay(dateValue: string | null) {
    if (!dateValue) return "Date TBD";

    return new Date(`${dateValue}T12:00:00`).toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  useEffect(() => {
    if (artistSlug) {
      loadArtist();
      loadGigs();
      trackAnalyticsEvent({
        artist_slug: artistSlug,
        event_type: "artist_page_view"
      });
    }
    const refresh = () => { setNow(new Date()); if (artistSlug) loadGigs(); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [artistSlug]);

  if (loading) {
    return (
      <main className="page">
        <div className="overlay">
          <div className="container">
            <div className="hero">
              <h1 className="title">Loading...</h1>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!artist) {
    return (
      <main className="page">
        <div className="overlay">
          <div className="container">
            <div className="hero">
              <h1 className="title">Artist Not Found</h1>
              <p className="tagline">This artist page is not available yet.</p>
              <Link className="btn" href="/">
                Back Home
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const artistName = artist.artist_name || "Artist";
  const logo = artist.logo_url || "";
  const websiteUrl = normalizeExternalUrl(artist.website);
  const facebookUrl = normalizeExternalUrl(artist.facebook);
  const instagramUrl = normalizeExternalUrl(artist.instagram);
  const youtubeUrl = normalizeExternalUrl(artist.youtube);

  const upcomingOccurrences = upcomingGigOccurrences(gigs, now);
  const nextOccurrence = upcomingOccurrences[0] || null;
  const tonight = isTonightOccurrence(nextOccurrence, now);

  function trackTip() {
    trackAnalyticsEvent({
      artist_slug: artistSlug,
      event_type: "tip_link_click",
      gig_id: nextOccurrence?.gig.id || null,
      occurrence_date:
        nextOccurrence?.occurrenceDate || null
    });
  }

  return (
    <main className="page" style={{ position: "relative", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 245,
          transform: "translateX(-50%)",
          width: "100vw",
          textAlign: "center",
          fontSize: "clamp(70px, 13vw, 200px)",
          fontWeight: 900,
          letterSpacing: "-7px",
          color: "rgba(255,255,255,0.07)",
          zIndex: 0,
          pointerEvents: "none",
          whiteSpace: "nowrap",
          lineHeight: 0.8
        }}
      >
        {artistName.toUpperCase()}
      </div>

      <div className="overlay" style={{ position: "relative", zIndex: 1 }}>
        <div className="container">
          <div className="hero">
            <h1 className="title">{tonight ? "Request tonight’s songs." : nextOccurrence ? "Help build the next show’s setlist." : "Suggest songs for future shows."}</h1>

            <p className="tagline">{tonight ? "Influence tomorrow’s setlist." : nextOccurrence ? "Request songs for the upcoming performance." : "Help shape what the artist plays next."}</p>

            <div
              className="event-card"
              style={{
                position: "relative",
                minHeight: 240,
                paddingRight: logo ? 260 : 24
              }}
            >
              <p className="performer">{artistName}</p>

              <div className="details">
                {nextOccurrence
                  ? `${
                      nextOccurrence.gig.venue_name || "Venue TBD"
                    } • ${formatGigDateForDisplay(
                      nextOccurrence.occurrenceDate
                    )} • ${formatGigTime(
                      nextOccurrence.gig.start_time,
                      nextOccurrence.gig.end_time
                    )}`
                  : "Upcoming gigs coming soon"}
              </div>

{nextOccurrence?.isPlaying && <p className="details">Playing Now</p>}

{nextOccurrence?.gig.allow_requests === false ? (
  <p className="details">Requests Disabled</p>
) : (
<Link
  className="btn"
  href={
    nextOccurrence
      ? `/${artist.artist_slug}/request-song?type=${tonight ? "tonight" : "future"}&gig=${
          nextOccurrence.gig.id
        }&occurrence=${nextOccurrence.occurrenceDate}`
      : `/${artist.artist_slug}/request-song?type=future`
  }
>
  {tonight ? "Request a Song" : nextOccurrence ? "Request Songs for This Gig" : "Suggest a Song"}
</Link>
)}

              {logo && (
                <div
                  style={{
                    position: "absolute",
                    top: 28,
                    right: 36,
                    width: 190,
                    height: 170,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <img
                    src={logo}
                    alt={`${artistName} Logo`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
                      display: "block"
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {methods.length > 0 && (
            <div className="section">
              <p><strong>Enjoying the music?</strong></p>
              <div className="details">
                {methods.length === 1 && methods[0].provider !== "Other"
                  ? `Tip ${artistName} directly on ${methods[0].provider}.`
                  : `Send a tip directly to ${artistName}.`}
              </div>
              <TipButton methods={methods} label={`Tip ${artistName}`} onTip={trackTip} />
            </div>
          )}

<div className="section">
  <h2>About the Artist</h2>
  <p>{artist.bio || "Artist bio coming soon."}</p>
</div>

<div className="section">
  <h2>Upcoming Appearances</h2>

  {upcomingOccurrences.length === 0 ? (
    <p className="empty">No upcoming gigs listed yet.</p>
  ) : (
    upcomingOccurrences.map((occurrence) => (
      <div
        key={`${occurrence.gig.id}-${occurrence.occurrenceDate}`}
        style={{
          borderTop: "1px solid #333",
          paddingTop: 14,
          marginTop: 14,
          display: "flex",
          flexDirection: "column",
          gap: 14,
          alignItems: "stretch"
        }}
      >
        <div style={{ width: "100%" }}>
          <p style={{ margin: "0 0 6px", fontWeight: 900 }}>
            {occurrence.gig.venue_name || "Venue TBD"}
          </p>

          <p className="details" style={{ margin: "0 0 6px" }}>
            {formatGigDateForDisplay(occurrence.occurrenceDate)} •{" "}
            {formatGigTime(
              occurrence.gig.start_time,
              occurrence.gig.end_time
            )}
          </p>

          <p className="details" style={{ margin: 0 }}>
            {occurrence.gig.venue_address || "Address TBD"} •{" "}
            {occurrence.gig.recurring_type || "One-Time"}
          </p>

          {occurrence.gig.special_note && (
            <p
              style={{
                marginTop: 8,
                color: "#d4af37",
                fontStyle: "italic"
              }}
            >
              {occurrence.gig.special_note}
            </p>
          )}
        </div>

        <div
          style={{
            minWidth: 240,
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "flex-start"
          }}
        >
          {occurrence.gig.allow_requests !== false ? (
            <Link
  className="btn secondary"
  href={`/${artist.artist_slug}/request-song?type=${isTonightOccurrence(occurrence, now) ? "tonight" : "future"}&gig=${
    occurrence.gig.id
  }&occurrence=${occurrence.occurrenceDate}`}
>
  Request Songs For This Gig
</Link>
          ) : (
            <div
              style={{
                padding: "10px 16px",
                borderRadius: 8,
                background: "#333",
                color: "#aaa",
                fontWeight: 700
              }}
            >
              Requests Disabled
            </div>
          )}
        </div>
      </div>
    ))
  )}
</div>

{(websiteUrl || facebookUrl || instagramUrl || youtubeUrl) && (
  <div className="section">
    <h2>Connect</h2>

    <div className="actions">
      {websiteUrl && (
        <a
          className="btn secondary"
          href={websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Website
        </a>
      )}

      {facebookUrl && (
        <a
          className="btn secondary"
          href={facebookUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Facebook
        </a>
      )}

      {instagramUrl && (
        <a
          className="btn secondary"
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Instagram
        </a>
      )}

      {youtubeUrl && (
        <a
          className="btn secondary"
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          YouTube
        </a>
      )}
    </div>
  </div>
)}
<section className="section">
  <h2>Artist merch</h2>
  <p className="empty">Preview T-shirts and sweatshirts featuring {artistName} and a personal U Call It QR code that brings fans back to this page.</p>
  <Link className="btn secondary" href={"/merch?collection=artist&artist=" + encodeURIComponent(artist.artist_slug)}>
    View artist designs
  </Link>
</section>
  </div>
      </div>
    </main>
  );
}
