"use client";

import QRCode from "qrcode";
import { useMemo } from "react";

export const shop = "https://www.ucallithappyhour.com/merch?collection=artist";
export const artRoot = "/merch-art/";

const placement = {
  "03": { width: 1124, height: 900, x: 558, y: 420, size: 218 },
  "29": { width: 1402, height: 1122, x: 700, y: 499, size: 264 },
};

// Render real modules over the bare metal pick. The logo occupies only the
// center of the high error correction code. Keep the finder patterns intact.
function codeFor(url: string) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "H" });
  const n = modules.size;
  let path = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!modules.get(y, x)) continue;
      const dx = (x + .5) / n - .5;
      const dy = (y + .5) / n - .5;
      if ((dx / .105) ** 2 + (dy / .119) ** 2 < 1) continue;
      path += "M" + x + " " + y + "h1v1h-1z";
    }
  }
  return { n, path };
}

export function ArtistPrint({
  id, name, url
}: {
  id: keyof typeof placement;
  name: string;
  url: string;
}) {
  const { width, height, x, y, size } = placement[id];
  const { n, path } = useMemo(() => codeFor(url || shop), [url]);
  const gold = id === "29";
  const letters = name.trim().toUpperCase();
  const max = gold ? 563 : 399;
  const letterSize = gold ? 52 : 45;
  const total = Array.from(letters).reduce((sum, c) =>
    sum + (/[MW@]/.test(c) ? 1 : /[I .,'!|]/.test(c) ? .38 : .75), 0);
  return (
    <svg viewBox={"0 0 " + width + " " + height} aria-hidden="true">
      <image href={artRoot + "artist-" + id + ".webp"} width={width} height={height} />
      <g transform={"translate(" + (x - size / 2) + " " + (y - size / 2) + ") scale(" + size / n + ")"}>
        <path d={path} fill={gold ? "#0a0502" : "#090609"} />
        <image href={artRoot + "pick-" + id + ".png"}
          x={n * .41} y={n * .3975} width={n * .18} height={n * .205} />
      </g>
      {letters && (
        <g>
          {gold ? (
            <image href={artRoot + "plate-29.webp"} x="320" y="951" width="760" height="97" />
          ) : (
            <rect x="347" y="740" width="408" height="42" fill="#060505" />
          )}
          <text x={gold ? 700 : 551} y={gold ? 1011 : 775}
            textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif"
            fontSize={letterSize} fontWeight="900" lengthAdjust="spacingAndGlyphs"
            textLength={Math.min(max, total * letterSize)}
            stroke={gold ? "#ffdc84" : "#f3e8d7"} strokeWidth="0.8"
            fill={gold ? "#f7bc53" : "#dfd3c3"}>{letters}</text>
        </g>
      )}
    </svg>
  );
}
