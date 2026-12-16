"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArtistPrint, artRoot } from "./print";
import "./merch.css";

const products = [
  { label: "T-shirt", price: 20 },
  { label: "Crewneck sweatshirt", price: 30 },
  { label: "Baseball cap", price: 20 },
];
const designs = {
  "29A": "Gold guitars",
  "03A": "Silver roses",
  "25A": "Gold roses",
  "59": "Silver guitars",
  "29": "Gold wings",
  "03": "Silver wings",
  classic: "Classic logo",
};
type Design = keyof typeof designs;
type Profile = { artist_slug: string; artist_name: string | null };
const fans: Design[] = ["29A", "03A", "25A", "59"];
const artists: Design[] = ["29", "03"];
const contact = "u.call.it.happy.hour@gmail.com";
const site = "https://www.ucallithappyhour.com/";
const title = (id: Design) => (id === "classic" ? "" : "#" + id + " · ") + designs[id];

export default function Merch() {
  return (
    <Suspense fallback={<main className="ucMerch">Loading merch…</main>}>
      <MerchTable />
    </Suspense>
  );
}

function MerchTable() {
  const params = useSearchParams();
  const artist = params.get("collection") === "artist";
  const requestedSlug = params.get("artist") || "";
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [customName, setCustomName] = useState<string | null>(null);
  const [selected, select] = useState(0);
  const [side, setSide] = useState<"front" | "back">("front");
  const [fanPrint, setFanPrint] = useState<Design>("29A");
  const [artistPrint, setArtistPrint] = useState<Design>("29");
  const [size, setSize] = useState("");
  const [qty, setQty] = useState("1");
  const [notice, setNotice] = useState("");
  const zoom = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setChoice(null);
    setCustomName(null);
  }, [requestedSlug]);

  useEffect(() => {
    if (!artist || profiles !== null) return;
    let live = true;
    async function loadProfiles() {
      try {
        // Only the public artist names and slugs shown on the home page.
        const { supabase } = await import("../../lib/supabase");
        const { data, error } = await supabase.from("artists")
          .select("artist_slug, artist_name").eq("is_active", true).order("artist_name");
        if (error) throw error;
        if (live) setProfiles((data || []).filter(p => p.artist_slug && p.artist_slug.length <= 120));
      } catch {
        if (live) setProfiles([]);
      }
    }
    loadProfiles();
    return () => { live = false; };
  }, [artist, profiles]);

  const profile = profiles?.find(p => p.artist_slug === (choice ?? requestedSlug));
  const name = artist ? (customName ?? profile?.artist_name ?? profile?.artist_slug ?? "") : "";
  const cap = selected === 2;
  const front = !cap && side === "front";
  const item = products[selected];
  const design = cap ? "classic" : artist ? artistPrint : fanPrint;
  const pickColor = design === "03A" || design === "59" || design === "03" ? "Silver" : "Gold";
  const personal = artist && design !== "classic";
  // Only generate personal codes from verified slugs, never an editable name.
  const page = profile ? site + encodeURIComponent(profile.artist_slug) : "";
  const qrUrl = page ? page + "?qr=1" : "";
  const line = (artist ? "Artist" : "Fan") + " · " + item.label;
  const sizeSurcharge = ["2XL", "3XL", "4XL", "5XL"].includes(size) ? 3 : 0;
  const unitPrice = item.price + (cap ? 0 : sizeSurcharge);
  const subtotal = unitPrice * Number(qty || 1);
  const previewTitle = cap ? title(design) : front ? pickColor + " distressed pick · Front left chest" : title(design) + " · Back";
  const message = [
    "Hi U Call It Happy Hour!",
    "Could you confirm availability and shipping for this item?",
    [
      line + " · $" + unitPrice + " each",
      cap ? "Design: " + title(design) : "Front: " + pickColor + " distressed guitar pick · left chest",
      !cap && "Back: " + title(design),
      artist && "Stage name: " + (name.trim() || "Please confirm with me"),
      personal && (profile
        ? "Artist page: " + (profile.artist_name || profile.artist_slug) + " (/" + profile.artist_slug + ")"
        : "Please confirm my artist page before printing."),
      personal && ("Personal U Call It QR: " + (qrUrl || "Use my artist page. I’ll send the link.")),
      !artist && design !== "classic" && "Fan QR: " + site,
      !cap && size && "Preferred size: " + size,
      "Quantity: " + (qty || "1") + " · Subtotal: $" + subtotal,
    ].filter(Boolean).join("\n"),
    "Thanks!",
  ].join("\n\n");
  const mail = "mailto:" + contact + "?subject=" +
    encodeURIComponent("Merch inquiry – " + line + " · " + title(design)) +
    "&body=" + encodeURIComponent(message);

  function artwork(id: Design) {
    if (id === "29" || id === "03") return <ArtistPrint id={id} url={qrUrl} name={name} />;
    if (id === "classic") {
      const label = name.trim() || "YOUR NAME";
      return (
        <span className="original">
          <svg viewBox="118 39 380 316" aria-hidden="true">
            <image href="/ucallit-logo.png.png" width="612" height="408" />
          </svg>
          {artist && <b style={{ fontSize: Math.min(10, 132 / label.length) + "cqw" }}>{label}</b>}
        </span>
      );
    }
    return <img src={artRoot + "fan-" + id + ".webp"} alt="" />;
  }

  const qrNote = !personal ? "" : profile
    ? "Your personal U Call It QR opens the song request page for " + (profile.artist_name || profile.artist_slug) + "."
    : "The sample QR opens this shop. Your printed QR will open your own U Call It artist page.";

  const frontArt = <img src={artRoot + "front-pick-" + pickColor.toLowerCase() + ".webp"} alt="" />;
  const previewArt = front ? frontArt : artwork(design);

  return (
    <main className="ucMerch" onChange={() => setNotice("")}>
      <header>
        <div>
          <Link href="/" className="back">← Home</Link>
          <h1>Merch <em>table</em></h1>
        </div>
        <nav aria-label="Merch collection">
          <Link href="/merch" scroll={false} aria-current={!artist ? "page" : undefined}
            onClick={() => { setSide("back"); if (cap) select(0); setNotice(""); }}>For fans</Link>
          <Link href={"/merch?collection=artist" + (requestedSlug ? "&artist=" + encodeURIComponent(requestedSlug) : "")}
            scroll={false} aria-current={artist ? "page" : undefined}
            onClick={() => { setSide("back"); if (cap) select(0); setNotice(""); }}>For artists</Link>
        </nav>
      </header>
      <div className="shopGrid">
        <section className="productView" aria-label="Product preview">
          {!cap && <div className="previewSides" role="group" aria-label="View front or back">
            <button aria-pressed={side === "front"} onClick={() => setSide("front")}>Front</button>
            <button aria-pressed={side === "back"} onClick={() => setSide("back")}>Back</button>
          </div>}
          <button className={"mockup" + (!cap && !front ? " backView" : "")} aria-label={"View artwork for " + previewTitle}
            style={{ backgroundPosition: cap ? "100.5% center" : selected * (front ? 50 : 100) + "% center" }}
            onClick={() => zoom.current?.showModal()}>
            <span className={"print " + (cap ? "cap" : front ? "chest" : "backPrint")} aria-hidden="true">
              {previewArt}
            </span>
            <span className="viewArt">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="10" cy="10" r="7" /><path d="M15 15l7 7M6 10h8M10 6v8" />
              </svg>
              View artwork
            </span>
          </button>
          <div className="legend" aria-live="polite"><strong>{previewTitle}</strong><span>{item.label}</span></div>
          {!cap && <p className="placementNote">{pickColor} pick on the front left chest (right side in the preview). Your selected design on the back.</p>}
          <dialog ref={zoom} aria-label={"Artwork for " + previewTitle}
            onClick={e => { if (e.target === e.currentTarget) zoom.current?.close(); }}>
            <div className="zoomTop">
              <strong>{previewTitle}</strong>
              <button onClick={() => zoom.current?.close()}>Close ×</button>
            </div>
            <div className="fullArt">{previewArt}</div>
            {!front && qrNote && <p>{qrNote}</p>}
          </dialog>
        </section>

        <section className="config" aria-label="Merch options">
          <div role="group" aria-label="Choose an item" className="productChoices">
            {products.map((product, i) => (
              <button key={product.label} aria-pressed={selected === i}
                onClick={() => { select(i); setNotice(""); }}>
                <span>{product.label}</span><strong>{"$" + (product.price + (i === 2 ? 0 : sizeSurcharge))}</strong>
              </button>
            ))}
          </div>
          {!cap ? (
            <div>
              <h2>{artist ? "Artist back designs" : "Fan back designs"}</h2>
              <div className={"designs " + (artist ? "artistDesigns" : "fanDesigns")} role="group" aria-label="Choose a back design">
                {(artist ? artists : fans).map(id => (
                  <button key={id} aria-pressed={design === id} aria-label={title(id)}
                    onClick={() => { (artist ? setArtistPrint : setFanPrint)(id); setSide("back"); setNotice(""); }}>
                    <span className="tile" aria-hidden="true">{artwork(id)}</span>
                  <span>{"#" + id}</span>
                  </button>
                ))}
              </div>
              {!artist && design !== "classic" && (
                <p>Scan the QR on the back of your tee or sweatshirt to find live artists on U Call It.</p>
              )}
            </div>
          ) : <p>Baseball caps feature the classic U Call It logo{artist ? " and your stage name" : ""}.</p>}

          {artist && (
            <div className="personalize">
              {personal && <>
                <h2>Your name and personal U Call It QR code</h2>
                <p>Fans scan the back of your shirt to visit your artist page and request songs.</p>
                <label>Your U Call It artist page
                  <select value={profile?.artist_slug || ""} disabled={!profiles?.length}
                    onChange={e => {
                      setChoice(e.target.value);
                      setCustomName(null);
                    }}>
                    <option value="">{profiles === null ? "Loading artists…" : profiles.length
                      ? "Choose your artist page" : "Confirm your page by email"}</option>
                    {profiles?.map(p => <option key={p.artist_slug} value={p.artist_slug}>
                      {p.artist_name || p.artist_slug} · /{p.artist_slug}
                    </option>)}
                  </select>
                </label>
              </>}
              <label>Stage name on the {cap ? "cap" : "back print"}
                <input type="text" placeholder="YOUR NAME" maxLength={48} value={name}
                  onChange={e => setCustomName(e.target.value)} />
              </label>
              {personal && <p className="hint" aria-live="polite">
                {profile ? <>Your QR opens <a href={page} target="_blank" rel="noreferrer">
                  ucallithappyhour.com/{profile.artist_slug}</a></> : qrNote}
                {profiles !== null && !profile && " Can’t find your page? Include its link in your email."}
              </p>}
            </div>
          )}
          <div className="order">
            <div className="fields">
              {!cap && <label>Preferred size
                <select value={size} onChange={e => setSize(e.target.value)}>
                  <option value="">Ask about sizes</option>
                  {["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"].map(s => <option key={s} value={s}>{s}{["2XL", "3XL", "4XL", "5XL"].includes(s) ? " (+$3)" : ""}</option>)}
                </select>
              </label>}
              <label>Quantity
                <input type="number" inputMode="numeric" min="1" step="1" max="9999" value={qty}
                  onChange={e => setQty(e.target.value.replace(/[^0-9]/g, "").replace(/^0+/, "").slice(0, 4))}
                  onBlur={() => { if (!qty) setQty("1"); }} />
              </label>
              <div aria-live="polite" className="total">Subtotal<strong>{"$" + subtotal}</strong></div>
            </div>
            <p className="hint">Ask about availability, shipping and any tax before ordering.</p>
            <div className="actions">
              <a className="send" href={mail}>Email inquiry</a>
              <button onClick={async () => {
                try {
                  await navigator.clipboard.writeText(message);
                  setNotice("Copied. Paste the inquiry into your email.");
                } catch {
                  setNotice("Select and copy the message below.");
                }
              }}>Copy inquiry</button>
            </div>
            <p className="hint" role="status">
              {notice || "Your email app opens a draft to"}{" "}
              <a href={"mailto:" + contact}>{contact}</a>
            </p>
            {notice.startsWith("Select") && <p style={{ whiteSpace: "pre-wrap" }}>{message}</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
