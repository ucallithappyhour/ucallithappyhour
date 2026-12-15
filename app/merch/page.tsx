"use client";

import Link from "next/link";
import { useState } from "react";

const products = ["T-shirt", "Crewneck sweatshirt", "Baseball cap"];
const prices = [30, 50, 25];
const contact = "u.call.it.happy.hour@gmail.com";
export default function Merch() {
  const [artist, setArtist] = useState(false);
  const [name, setName] = useState("");
  const [selected, select] = useState(0);
  const [size, setSize] = useState("");
  const [qty, setQty] = useState("1");
  const [notice, setNotice] = useState("");
  const subtotal = prices[selected] * Number(qty || "1");
  const item = products[selected];
  const line = (artist ? "Artist" : "Fan") + " · " + item;
  const message = [
    "Hi U Call It Happy Hour!",
    "",
    "Could you confirm availability and shipping for the following merch?",
    "",
    line + " · $" + prices[selected] + " each",
    artist ? "Stage name: " + (name.trim() || "To be decided") : "",
    selected !== 2 && size ? "Preferred size: " + size : "",
    "Quantity: " + (qty || "1") + " · Subtotal: $" + subtotal,
    "",
    "Thanks!",
  ]
    .filter((v, i) => v || [1, 3, 8].includes(i))
    .join("\n");
  const mail =
    "mailto:" +
    contact +
    "?subject=" +
    encodeURIComponent("Merch inquiry – " + line) +
    "&body=" +
    encodeURIComponent(message);
  return (
    <main className="ucMerch" onChange={() => setNotice("")}>
      <style>{`
  body:has(.ucMerch) .siteLogo{width:178px}
  body:has(.ucMerch) .siteLogoWrap{background:#101012}
  .ucMerch{background:#101012;color:#faf6ed;font:16px/1.45 Arial,sans-serif;padding:0 max(18px,calc((100% - 1140px)/2)) 85px}
  .ucMerch a{color:#ffcf56;text-decoration:none}
  .ucMerch nav,.ucMerch .mrow{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
  .ucMerch nav{border-block:1px solid #393735;padding:12px 0;font-size:14px}
  .ucMerch small{font:bold 11px Arial;letter-spacing:2px;color:#ffcf56}
  .ucMerch h1{font:900 clamp(46px,6vw,84px)/1 'League Spartan',Arial,sans-serif;letter-spacing:-.045em;margin:0}
  .ucMerch h1 span{color:#ffce4c}
  .ucMerch .mhead{margin:32px 0 10px}
  .ucMerch button,.ucMerch .send,.ucMerch input,.ucMerch select{border:1px solid #515052;border-radius:10px;color:inherit;background:#242426;padding:13px 17px;font:bold 16px Arial;cursor:pointer}
  .ucMerch :focus-visible{outline:3px solid #98caff;outline-offset:3px}
  .ucMerch .switch{display:flex;gap:5px}
  .ucMerch .switch [aria-pressed=true],.ucMerch .send{color:#151413;background:#ffce4c;border-color:#ffce4c}
  .ucMerch p{color:#d3d0ca;margin:10px 0 18px}
  .ucMerch .items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:24px 0}
  .ucMerch .items button{padding:0;overflow:hidden;text-align:left;border:2px solid transparent;border-radius:17px}
  .ucMerch .items button:hover{border-color:#b8ac92}
  .ucMerch .items button[aria-pressed=true]{border-color:#ffce4c}
  .ucMerch .mock{display:block;position:relative;width:100%;aspect-ratio:1;background:#e3c4a1 url(/merch.webp) no-repeat;background-size:300% 100%;container-type:inline-size}
  .ucMerch .mock img{position:absolute;left:50%;transform:translateX(-50%);opacity:.94;width:52%;top:22%}
  .ucMerch .mock.hat img{top:21%;width:41%}
  .ucMerch .custom img{top:20%;width:43%}
  .ucMerch .custom.hat img{top:19%;width:36%}
  .ucMerch .mock b{position:absolute;top:48%;left:50%;transform:translateX(-50%);color:#fff3d7;white-space:nowrap;font-family:Arial;text-transform:uppercase}
  .ucMerch .hat b{top:43%}
  .ucMerch .caption{display:flex;justify-content:space-between;align-items:center;padding:18px 14px;gap:6px}
  .ucMerch .caption i{display:grid;place-items:center;font:700 16px Arial;border:1px solid #868380;border-radius:50%;width:23px;height:23px;flex-shrink:0}
  .ucMerch [aria-pressed=true] i{background:#ffce4c;color:#111;border-color:#ffce4c}
  .ucMerch .ask{background:#1c1c20;border-radius:18px;padding:26px}
  .ucMerch h2{font:bold 24px Arial;margin:6px 0}
  .ucMerch .opts{display:flex;gap:14px;flex-wrap:wrap;align-items:end}
  .ucMerch input,.ucMerch select{display:block;margin-top:6px;max-width:100%;font-weight:400}
  .ucMerch input[type=text]{width:330px;cursor:text}
  .ucMerch input[type=number]{width:95px}
  .ucMerch label{display:block;font-size:14px}
  .ucMerch .fine{font-size:14px;margin-bottom:0;overflow-wrap:anywhere}
  @media(max-width:720px){.ucMerch .items{gap:10px;grid-template-columns:1fr}.ucMerch .items button{display:flex;align-items:center}.ucMerch .mock{width:43%;flex-shrink:0}.ucMerch .caption{flex:1;padding:10px}.ucMerch .ask{padding:17px}.ucMerch .opts{gap:10px}.ucMerch .send{text-align:center;width:100%}.ucMerch .switch{width:100%}.ucMerch .switch button{flex:1}}
  `}</style>
      <nav>
        <Link href="/">← Home</Link>
        <small>MERCH PREVIEW</small>
      </nav>
      <div className="mhead mrow">
        <h1>
          Merch <span>table</span>
        </h1>
        <div className="switch" role="group" aria-label="Collection">
          {["For fans", "For artists"].map((t, i) => (
            <button
              key={t}
              aria-pressed={artist === !!i}
              onClick={() => {
                setArtist(!!i);
                setNotice("");
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <p>
        {artist
          ? "Preview your stage name under the U Call It logo."
          : "Pick your favorite U Call It Happy Hour design to ask about availability."}
      </p>
      {artist && (
        <label>
          Stage name (optional)
          <input
            type="text"
            placeholder="Your stage name"
            value={name}
            maxLength={36}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
      )}
      <div className="items" role="group" aria-label="Choose an item">
        {products.map((product, i) => {
          const sample = name.trim() || "Your name";
          return (
            <button
              key={product}
              aria-pressed={selected === i}
              onClick={() => {
                select(i);
                setNotice("");
              }}
            >
              <span
                aria-hidden="true"
                className={
                  "mock " + (i === 2 ? "hat " : "") + (artist ? "custom" : "")
                }
                style={{ backgroundPosition: 50 * i + "% center" }}
              >
                <img src="/ucallit-logo.png.png" alt="" />
                {artist && (
                  <b
                    style={{
                      fontSize:
                        Math.min(4.2, 51 / sample.toUpperCase().length) + "cqw",
                    }}
                  >
                    {sample}
                  </b>
                )}
              </span>
              <span className="caption">
                <span>{product}<strong style={{display:"block",color:"#ffcf56",marginTop:5}}>${prices[i]}</strong></span>
                <i aria-hidden="true">{selected === i ? "✓" : ""}</i>
              </span>
            </button>
          );
        })}
      </div>
      <section className="ask">
        <small>PRICE &amp; AVAILABILITY</small>
        <h2 aria-live="polite">{line} · ${prices[selected]} each</h2>
        <p>
          These designs are previews. Ask us about sizes, availability and shipping
          before placing an order.
        </p>
        <p aria-live="polite">Subtotal <strong>${subtotal}</strong> before shipping and any applicable tax.</p>
        <div className="opts">
          {selected !== 2 && (
            <label>
              Preferred size
              <select value={size} onChange={(e) => setSize(e.target.value)}>
                <option value="">Ask about sizes</option>
                {["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </label>
          )}
          <label>
            Quantity
            <input
              type="number"
              min="1"
              step="1"
              value={qty}
              onChange={(e) =>
                setQty(
                  e.target.value
                    .replace(/[^0-9]/g, "")
                    .replace(/^0+/, "")
                    .slice(0, 4),
                )
              }
              onBlur={() => {
                if (!qty) setQty("1");
              }}
            />
          </label>
          <a className="send" href={mail}>
            Email inquiry ↗
          </a>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(message);
                setNotice("Copied. Paste the inquiry into your email.");
              } catch {
                setNotice("Select and copy the message below.");
              }
            }}
          >
            Copy inquiry
          </button>
        </div>
        <p className="fine" role="status">
          {notice || "Your email app opens a draft. Send it when you're ready."}{" "}
          <a href={"mailto:" + contact}>{contact}</a>
        </p>
        {notice.startsWith("Select") && (
          <p style={{ whiteSpace: "pre-wrap" }}>{message}</p>
        )}
      </section>
    </main>
  );
}
