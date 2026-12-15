"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import QRCode from "qrcode";
import { useRef, useMemo } from "react";
type Artist = {
  artist_slug: string;
  artist_name: string | null;
  referral_code: string | null;
  logo_url: string | null;
};

export default function MarketingKitPage() {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [message, setMessage] = useState("Loading your marketing kit...");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    loadArtist().catch(() =>
      setMessage("Could not load the kit. Refresh to retry."),
    );
  }, []);

  async function loadArtist() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.email) {
      setMessage("Please log in to view your marketing kit.");
      return;
    }

    const { data, error } = await supabase
      .from("artists")
      .select("artist_slug, artist_name, referral_code, logo_url")
      .eq("owner_email", user.email)
      .maybeSingle();

    if (error || !data) {
      setMessage("Artist not found.");
      return;
    }

    setArtist(data);
    setMessage("");
  }

  async function copyText(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("Copy failed");
      setTimeout(() => setCopied(""), 1800);
    }
  }

  if (!artist) {
    return (
      <main className="page">
        <div className="overlay">
          <div className="container">
            <section
              className="accountCard"
              style={{ maxWidth: 760, margin: "0 auto" }}
            >
              <h1 className="title">Marketing Kit</h1>
              <p className="tagline">{message}</p>

              {!message.startsWith("Loading") && (
                <div className="actions" style={{ marginTop: 24 }}>
                  <Link className="btn" href="/account">
                    Back to account →
                  </Link>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    );
  }

  return <Studio artist={artist} copied={copied} copy={copyText} />;
}

const formats = [
  ["Feed", "1080 × 1350", 1350],
  ["Story", "1080 × 1920", 1920],
  ["Square", "1080 × 1080", 1080],
  ["Flyer", "US Letter PDF", 1440],
  ["Table tent", "Foldable PDF", 720],
] as const;

function picture(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const im = new Image();
    const timer = setTimeout(() => resolve(null), 6500);
    im.crossOrigin = "anonymous";
    im.onload = () => {
      clearTimeout(timer);
      resolve(im);
    };
    im.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    im.src = url;
  });
}

function draw(
  canvas: HTMLCanvasElement,
  index: number,
  name: string,
  detail: string,
  link: string,
  qr: HTMLCanvasElement,
  photo: HTMLImageElement | null,
  brand: HTMLImageElement | null,
) {
  const h = formats[index][2],
    scale = index >= 3 ? 2 : 1;
  canvas.width = 1080 * scale;
  canvas.height = h * scale;
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  const gold = "#ffca47",
    white = "#fffaf0",
    ink = "#090b11";
  const rect = (
    x: number,
    y: number,
    w: number,
    height: number,
    color: string,
  ) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, height);
  };
  function type(
    str: string,
    x: number,
    y: number,
    size: number,
    width: number,
    color = white,
    weight = 900,
  ) {
    c.font = weight + " " + size + "px Arial, sans-serif";
    c.fillStyle = color;
    c.fillText(str, x, y, width);
  }
  rect(0, 0, 1080, h, ink);
  const tent = index === 4,
    story = index === 1;
  const base = h - (story ? 710 : tent ? 305 : 395);
  const halo = c.createRadialGradient(
    810,
    base * 0.34,
    0,
    810,
    base * 0.34,
    820,
  );
  halo.addColorStop(0, "#976128");
  halo.addColorStop(0.55, "#352419");
  halo.addColorStop(1, ink);
  c.fillStyle = halo;
  c.fillRect(0, 0, 1080, base);
  // Record grooves and label keep the artwork usable without a portrait.
  c.save();
  c.translate(810, base * 0.34);
  const radius = Math.min(430, base * 0.5);
  for (let i = radius; i > radius * 0.39; i -= 4) {
    c.beginPath();
    c.arc(0, 0, i, 0, Math.PI * 2);
    c.lineWidth = 3;
    c.strokeStyle = i % 20 < 4 ? "#413729" : "#151417";
    c.stroke();
  }
  c.beginPath();
  c.arc(0, 0, radius * 0.39, 0, Math.PI * 2);
  c.fillStyle = gold;
  c.fill();
  c.beginPath();
  c.arc(0, 0, 14, 0, Math.PI * 2);
  c.fillStyle = ink;
  c.fill();
  c.restore();
  if (photo) {
    const side = tent ? 239 : Math.min(690, base * 0.83);
    const ratio = Math.min(side / photo.width, side / photo.height);
    const w = photo.width * ratio,
      ph = photo.height * ratio;
    const x = 775 - w / 2,
      y = tent
        ? 114 - ph / 2
        : Math.max(story ? 210 : 24, base * 0.38 - ph / 2);
    c.save();
    if (photo.src.startsWith("blob:")) {
      c.beginPath();
      c.arc(775, y + ph / 2, side * 0.42, 0, 2 * Math.PI);
      c.clip();
    }
    c.drawImage(photo, x, y, w, ph);
    c.restore();
  }
  const shade = c.createLinearGradient(0, base - (tent ? 205 : 340), 0, base);
  shade.addColorStop(0, "rgba(9,11,17,0)");
  shade.addColorStop(0.8, ink);
  c.fillStyle = shade;
  c.fillRect(0, base - (tent ? 205 : 340), 1080, 340);
  const top = story ? 255 : tent ? 16 : 48;
  if (brand) c.drawImage(brand, 5, top - 14, 300, 200);
  else type("U CALL IT HAPPY HOUR", 55, top + 54, 31, 370, gold);
  const nameY = base - (detail ? (tent ? 83 : 110) : 53);
  const font = Math.min(
    tent ? 85 : 144,
    Math.max(56, 1650 / Math.max(1, name.length)),
  );
  type(name.toUpperCase(), 52, nameY, font, 976);
  if (detail) type(detail, 56, base - (tent ? 29 : 45), 40, 966, gold, 700);
  rect(54, base, 972, 5, gold);
  const q = tent ? 235 : 300;
  c.imageSmoothingEnabled = false;
  c.drawImage(qr, 1026 - q, base + 36, q, q);
  type("REQUEST", 54, base + (tent ? 92 : 120), tent ? 75 : 95, 625, gold);
  type("A SONG", 54, base + (tent ? 165 : 210), tent ? 75 : 95, 625);
  type(
    "Scan the code or visit",
    57,
    base + (tent ? 211 : 270),
    31,
    610,
    white,
    400,
  );
  type(link, 57, base + (tent ? 252 : 315), 33, 635, gold);
}

async function exportArt(
  canvas: HTMLCanvasElement,
  index: number,
  slug: string,
  url: string,
) {
  const png = canvas.toDataURL("image/png");
  if (index < 3)
    return save(png, slug + "-" + formats[index][0].toLowerCase() + ".png");
  const { PDFDocument, degrees, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const image = await pdf.embedPng(png);
  if (index === 3)
    page.drawImage(image, { x: 36, y: 36, width: 540, height: 720 });
  else {
    page.drawImage(image, { x: 36, y: 30, width: 540, height: 360 });
    page.drawImage(image, {
      x: 576,
      y: 762,
      width: 540,
      height: 360,
      rotate: degrees(180),
    });
    page.drawLine({
      start: { x: 24, y: 396 },
      end: { x: 588, y: 396 },
      color: rgb(0.5, 0.5, 0.5),
      dashArray: [4, 4],
      thickness: 0.6,
    });
  }
  pdf.setTitle(slug + " | " + formats[index][0]);
  pdf.setSubject(url);
  save(
    await pdf.saveAsBase64({ dataUri: true }),
    slug + (index === 3 ? "-flyer.pdf" : "-table-tent.pdf"),
  );
}
function save(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
function Studio({
  artist,
  copied,
  copy,
}: {
  artist: Artist;
  copied: string;
  copy: (label: string, value: string) => Promise<void>;
}) {
  const name = artist.artist_name || artist.artist_slug;
  const slug = artist.artist_slug;
  const site = "https://www.ucallithappyhour.com";
  const link = site + "/" + encodeURIComponent(slug);
  const referral = artist.referral_code
    ? site + "/register?ref=" + encodeURIComponent(artist.referral_code)
    : "";
  const [format, setFormat] = useState(0);
  const [detail, setDetail] = useState("");
  const [photo, setPhoto] = useState(artist.logo_url || "");
  const [images, setImages] = useState<{
    brand: HTMLImageElement | null;
    photo: HTMLImageElement | null;
    source: string;
  } | null>(null);
  const [codes, setCodes] = useState<HTMLCanvasElement[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const art = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    Promise.all(
      [link + "?qr=1", ...(referral ? [referral] : [])].map((value) =>
        QRCode.toCanvas(value, {
          width: 1600,
          margin: 5,
          errorCorrectionLevel: "Q",
        }),
      ),
    )
      .then((items) => {
        if (live) setCodes(items);
      })
      .catch(() => setError("Could not prepare QR codes. Reload to retry."));
    return () => {
      live = false;
    };
  }, [link, referral]);
  useEffect(() => {
    let live = true;
    Promise.all([picture("/ucallit-logo.png.png"), picture(photo)]).then(
      ([brand, img]) => {
        if (live) setImages({ brand, photo: img, source: photo });
      },
    );
    return () => {
      live = false;
      if (photo.startsWith("blob:")) URL.revokeObjectURL(photo);
    };
  }, [photo]);
  const previews = useMemo(
    () => codes.map((code) => code.toDataURL()),
    [codes],
  );
  const ready = !!codes[0] && images?.source === photo;
  useEffect(() => {
    if (ready && images && art.current)
      draw(
        art.current,
        format,
        name,
        detail.trim(),
        "ucallithappyhour.com/" + slug,
        codes[0],
        images.photo,
        images.brand,
      );
  }, [ready, images, format, name, detail, slug, codes]);
  const caption =
    "What should I play next? 🎶" +
    (detail.trim() ? "\n" + detail.trim() : "") +
    "\nBrowse my songs and send your request here 👇\n" +
    link;
  const pitch =
    "I use U Call It Happy Hour for song requests. You save $20 with my link, and I earn $20 when you complete setup. " +
    referral;
  function codeCard(i: number, title: string, href: string) {
    return (
      <section className="code">
        {codes[i] && (
          <img
            alt={title + " QR code"}
            width="116"
            height="116"
            src={previews[i]}
          />
        )}
        <div>
          <small>{i ? "FOR MUSICIANS" : "FOR FANS"}</small>
          <h3>{title}</h3>
          <p>
            {i
              ? "They save $20. You earn $20 after setup."
              : "Display at the venue or print on stickers."}
          </p>
          <div className="row">
            <button
              disabled={!codes[i]}
              onClick={() =>
                save(
                  previews[i],
                  slug + (i ? "-referral" : "-requests") + ".png",
                )
              }
            >
              Save QR
            </button>
            <button
              disabled={!codes[i]}
              onClick={() => {
                const win = window.open("", "_blank");
                if (!win) {
                  setError("Allow pop-ups to print, or save the QR code.");
                  return;
                }
                win.opener = null;
                win.document.title = title;
                const heading = win.document.createElement("h1");
                heading.textContent = name + " · " + title;
                const img = win.document.createElement("img");
                img.style.width = "min(90%, 5in)";
                img.onload = () => win.print();
                img.src = previews[i];
                win.document.body.style.cssText =
                  "text-align:center;font-family:Arial;padding:32px;overflow-wrap:anywhere";
                win.document.body.append(
                  heading,
                  img,
                  win.document.createElement("br"),
                  href,
                );
              }}
            >
              Print QR
            </button>
            <button onClick={() => copy(title + " link", href)}>
              Copy link
            </button>
            {i === 1 && (
              <button onClick={() => copy("Invite", pitch)}>Copy invite</button>
            )}
          </div>
        </div>
      </section>
    );
  }
  return (
    <main className="marketingStudio">
      <style>{`
    .marketingStudio{background:#0d0e12;color:#fffaf0;min-height:100vh;padding:30px max(16px,calc(50% - 560px)) 100px;font:16px/1.4 Arial,sans-serif}
    .marketingStudio *{box-sizing:border-box}
    .marketingStudio a,.marketingStudio small{color:#ffcc55;font-weight:bold;text-decoration:none}
    .marketingStudio small{letter-spacing:2px;font-size:11px}
    .marketingStudio header,.marketingStudio .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .marketingStudio header{justify-content:space-between;margin-bottom:32px}
    .marketingStudio h1{font:bold clamp(32px,5vw,56px)/1.1 Arial;margin:6px 0 25px;overflow-wrap:anywhere}
    .marketingStudio h3{font:bold 22px Arial;margin:4px 0}
    .marketingStudio p{color:#c1c1ca;font-size:14px;margin:8px 0 16px;white-space:pre-line;overflow-wrap:anywhere}
    .marketingStudio .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px}
    .marketingStudio section{background:#191b21;border:1px solid #33353c;border-radius:18px;padding:24px;min-width:0}
    .marketingStudio .stage{background:radial-gradient(#444046,#202127);display:grid;place-items:center;min-height:320px}
    .marketingStudio canvas{width:auto;height:auto;max-width:100%;max-height:550px;box-shadow:0 9px 30px #0007}
    .marketingStudio button,.marketingStudio .file{font:bold 14px Arial;padding:12px;border-radius:9px;background:#282b33;color:white;border:1px solid #474952;cursor:pointer;text-align:center}
    .marketingStudio button:hover,.marketingStudio .file:hover{border-color:#ffcb43}
    .marketingStudio button[aria-pressed=true],.marketingStudio .primary{background:#ffcb43;color:#14100a;border-color:#ffcb43}
    .marketingStudio .primary{width:100%;font-size:16px;padding:16px;margin-top:18px}
    .marketingStudio button:disabled{opacity:.6;cursor:wait}
    .marketingStudio input[type=text]{display:block;width:100%;background:#101115;padding:14px;color:white;border-radius:8px;border:1px solid #505158;font-size:16px;margin:8px 0 16px}
    .marketingStudio .file:focus-within{outline:2px solid white}
    .marketingStudio .code{display:flex;align-items:center;gap:20px}
    .marketingStudio hr{border:0;border-top:1px solid #3c3e45;margin:22px 0}
    .marketingStudio output:not(:empty){position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:white;color:black;padding:12px 20px;border-radius:10px;z-index:2000}
    @media(max-width:850px){.marketingStudio .grid{grid-template-columns:minmax(0,1fr)}.marketingStudio section{padding:16px}.marketingStudio canvas{max-height:390px}.marketingStudio .code{flex-wrap:wrap}}
    `}</style>
      <header>
        <Link href="/account">← Account</Link>
        <a href={link} target="_blank" rel="noreferrer">
          View artist page ↗
        </a>
      </header>
      <small>U CALL IT HAPPY HOUR · MARKETING KIT</small>
      <h1>{name}</h1>
      <div className="grid">
        <section className="stage">
          {!ready && <p>{error || "Preparing preview…"}</p>}
          <canvas
            ref={art}
            hidden={!ready}
            aria-label={name + " " + formats[format][0] + " preview"}
          />
        </section>
        <section>
          <h3>Promote your show</h3>
          <p>Choose a format for social media or print.</p>
          <div className="row">
            {formats.map(([label], i) => (
              <button
                key={label}
                aria-pressed={format === i}
                onClick={() => setFormat(i)}
              >
                {label}
              </button>
            ))}
          </div>
          <p>
            {formats[format][1]}
            {format === 4
              ? " · Print at actual size, then fold along the dashed line. Preview shows one side."
              : format === 3
                ? " · Print at actual size."
                : " · PNG"}
          </p>
          <label>
            Show details (optional)
            <input
              type="text"
              value={detail}
              maxLength={48}
              placeholder="Friday · 7 PM · Venue name"
              onChange={(e) => setDetail(e.target.value)}
            />
          </label>
          <div className="row">
            <label className="file">
              Choose photo
              <input
                style={{
                  position: "absolute",
                  width: 1,
                  height: 1,
                  opacity: 0,
                }}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  e.target.value = "";
                  if (
                    file.size > 15000000 ||
                    !["image/jpeg", "image/png", "image/webp"].includes(
                      file.type,
                    )
                  ) {
                    setError("Choose a JPG, PNG or WebP under 15 MB.");
                    return;
                  }
                  setError("");
                  setPhoto(URL.createObjectURL(file));
                }}
              />
            </label>
            {photo && (
              <button onClick={() => setPhoto("")}>Use vinyl design</button>
            )}
            {artist.logo_url && photo !== artist.logo_url && (
              <button onClick={() => setPhoto(artist.logo_url || "")}>
                Restore logo
              </button>
            )}
          </div>
          <p>
            {ready && photo && !images?.photo
              ? "Image unavailable. Using vinyl artwork. Choose a local photo to replace it."
              : "Changes apply only to this kit. Your profile stays the same."}
          </p>
          <button
            disabled={!ready || busy}
            className="primary"
            onClick={async () => {
              if (!art.current) return;
              setBusy(true);
              setError("");
              try {
                await exportArt(art.current, format, slug, link);
              } catch {
                setError(
                  "Download failed. Please retry or use the vinyl design.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy
              ? "Preparing file…"
              : "Download " +
                formats[format][0] +
                " · " +
                (format >= 3 ? "PDF" : "PNG")}
          </button>
          {format === 3 && (
            <button
              style={{ marginTop: 8 }}
              disabled={!ready}
              onClick={() =>
                art.current &&
                save(art.current.toDataURL(), slug + "-flyer.png")
              }
            >
              Save flyer as PNG
            </button>
          )}
          {error && <p role="alert">{error}</p>}
          <hr />
          <small>SOCIAL CAPTION</small>
          <p>{caption}</p>
          <button onClick={() => copy("Caption", caption)}>Copy caption</button>
        </section>
      </div>
      <div className="grid">
        {codeCard(0, "Song requests", link + "?qr=1")}
        {referral ? (
          codeCard(1, "Artist referrals", referral)
        ) : (
          <section>
            Referral code unavailable. Contact support for a referral link.
          </section>
        )}
      </div>
      <details>
        <summary>How to use your kit</summary>
        <p>
          Put the table tent on the bar or at each table. Mention the code early
          in your set and again after a break. Try saying “Scan the code, pick a
          song and tell me who it’s for.” Share your referral code separately
          with other musicians.
        </p>
      </details>
      <output aria-live="polite">
        {copied && (copied === "Copy failed" ? copied : copied + " copied")}
      </output>
    </main>
  );
}
