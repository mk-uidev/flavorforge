import { ImageResponse } from "next/og";
import { SITE } from "./config";
import { dayPart, omr, time12 } from "./format";
import type { ReceiptData } from "./receiptData";

const INK = "#1b1b1f";
const MUTED = "#6f6f78";
const ACCENT = "#ff8a1f";
const PAPER = "#fffdf8";
const BG = "linear-gradient(180deg, #ffb066, #ff8a1f)";
const DASH = "2px dashed #cfcac0";

const heading = (d: ReceiptData) => (d.kind === "catering" ? "CATERING ORDER" : "ORDER RECEIPT");
const when = (d: ReceiptData) => (d.kind === "catering" ? "Event" : "Pickup");
const timeText = (d: ReceiptData) => (d.time ? `${time12(d.time)} · ${dayPart(d.time)}` : "");

function metaRows(d: ReceiptData) {
  const rows: [string, string][] = [];
  if (d.orderNo) rows.push(["Order no.", d.orderNo]);
  if (d.name) rows.push(["Name", d.name]);
  if (d.kind === "catering" && d.guests) rows.push(["Guests", String(d.guests)]);
  if (d.date) rows.push([`${when(d)} date`, d.date]);
  if (d.time) rows.push([`${when(d)} time`, timeText(d)]);
  rows.push(["Pickup at", SITE.pickup]);
  return rows;
}

const wraps = (label: string) => (label.length > 33 ? 2 : 1);

/** Full tall receipt (shown on the review screen and the receipt page). */
function full(d: ReceiptData) {
  const meta = metaRows(d);
  // Satori needs a fixed canvas height, so compute it from the content (and keep a little slack:
  // spare space at the bottom is harmless, a too-small canvas clips the footer).
  const nameExtra = d.name.length > 30 ? 32 : 0;
  const height =
    732 + // padding, header, dividers, totals box and footer
    meta.length * 40 + nameExtra +
    d.items.reduce((a, it) => a + wraps(it.label) * 34 + 24, 0) +
    (d.fryChoice ? 18 : 0) +
    (d.fryCost ? 42 : 0) +
    40;
  return {
    height,
    node: (
      <div style={{ display: "flex", width: 800, height, padding: 40, background: BG }}>
        <div style={{ display: "flex", flexDirection: "column", width: "100%", background: PAPER, borderRadius: 24, padding: "44px 48px", boxShadow: "0 10px 30px rgba(0,0,0,0.25)" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ fontSize: 46, fontWeight: 700, color: INK }}>{SITE.name}</div>
            <div style={{ fontSize: 22, color: MUTED, marginTop: 4 }}>{SITE.tagline}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: ACCENT, marginTop: 28 }}>{heading(d)}</div>
          </div>
          <div style={{ display: "flex", borderTop: DASH, marginTop: 28 }} />
          <div style={{ display: "flex", flexDirection: "column", marginTop: 24 }}>
            {meta.map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 24, minHeight: 40, alignItems: "center" }}>
                <div style={{ color: MUTED }}>{k}</div>
                <div style={{ color: INK, fontWeight: 600, maxWidth: 440, textAlign: "right" }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", borderTop: DASH, marginTop: 20 }} />
          <div style={{ display: "flex", flexDirection: "column", marginTop: 24 }}>
            {d.items.map((it, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: 24, fontSize: 26 }}>
                <div style={{ display: "flex", flex: 1, paddingRight: 16 }}>
                  <div style={{ width: 76, color: ACCENT, fontWeight: 700 }}>{`${it.qty}×`}</div>
                  <div style={{ flex: 1, color: INK, fontWeight: 600, lineHeight: 1.3 }}>{it.label}</div>
                </div>
                <div style={{ color: ACCENT, fontWeight: 700 }}>{omr(it.line)}</div>
              </div>
            ))}
            {d.fryChoice && (
              <div style={{ display: "flex", fontSize: 22, color: MUTED, paddingLeft: 76, marginTop: -8 }}>
                {d.fryChoice === "fried" ? "Frying: fried for you" : "Frying: frozen, ready to fry"}
              </div>
            )}
          </div>
          <div style={{ display: "flex", borderTop: DASH, marginTop: 24 }} />
          <div style={{ display: "flex", flexDirection: "column", marginTop: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: MUTED, fontWeight: 600, height: 42 }}>
              <div>Items</div>
              <div style={{ color: ACCENT }}>{`OMR ${omr(d.subtotal)}`}</div>
            </div>
            {d.fryCost > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: MUTED, fontWeight: 600, height: 42 }}>
                <div>Frying</div>
                <div style={{ color: ACCENT }}>{`OMR ${omr(d.fryCost)}`}</div>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff1e0", borderRadius: 16, padding: "0 16px", height: 72, marginTop: 8, fontSize: 34, fontWeight: 700 }}>
              <div style={{ color: INK }}>TOTAL</div>
              <div style={{ color: ACCENT }}>{`OMR ${omr(d.total)}`}</div>
            </div>
          </div>
          <div style={{ display: "flex", borderTop: DASH, marginTop: 28 }} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 26, fontSize: 21, color: MUTED }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: INK, marginBottom: 8 }}>Thank you!</div>
            <div>{`Pickup: ${SITE.pickup}`}</div>
            <div style={{ marginTop: 4 }}>{`WhatsApp ${SITE.whatsappDisplay} · 1 day's notice needed`}</div>
          </div>
        </div>
      </div>
    ),
  };
}

/** 1200×630 summary card used as the WhatsApp link preview. */
function card(d: ReceiptData) {
  const shown = d.items.slice(0, 4);
  const more = d.items.length - shown.length;
  return (
    <div style={{ display: "flex", width: 1200, height: 630, padding: 40, background: BG }}>
      <div style={{ display: "flex", width: "100%", background: PAPER, borderRadius: 28, padding: "40px 48px", boxShadow: "0 10px 30px rgba(0,0,0,0.25)" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 440, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 50, fontWeight: 700, color: INK }}>{SITE.name}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: ACCENT, marginTop: 8 }}>{heading(d)}</div>
            {d.orderNo && <div style={{ fontSize: 34, fontWeight: 700, color: INK, marginTop: 14 }}>{`#${d.orderNo}`}</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 28, color: INK }}>
            {d.name && <div style={{ fontSize: 38, fontWeight: 700, marginBottom: 10 }}>{d.name}</div>}
            {d.kind === "catering" && d.guests > 0 && <div style={{ color: MUTED }}>{`${d.guests} guests`}</div>}
            {d.date && <div style={{ fontWeight: 600 }}>{d.date}</div>}
            {d.time && <div style={{ fontWeight: 600 }}>{timeText(d)}</div>}
          </div>
        </div>
        <div style={{ display: "flex", borderLeft: DASH, margin: "0 40px" }} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 28 }}>
            {shown.map((it, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={{ display: "flex", flex: 1, paddingRight: 12, color: INK, fontWeight: 600 }}>
                  <div style={{ color: ACCENT, marginRight: 12 }}>{`${it.qty}×`}</div>
                  <div style={{ flex: 1 }}>{it.label.replace(/ \((\d+ pcs|portions)\)$/, "")}</div>
                </div>
                <div style={{ color: ACCENT, fontWeight: 700 }}>{omr(it.line)}</div>
              </div>
            ))}
            {more > 0 && <div style={{ color: MUTED, fontSize: 24 }}>{`+ ${more} more item${more > 1 ? "s" : ""}`}</div>}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff1e0", borderRadius: 18, padding: "0 24px", height: 96, fontSize: 42, fontWeight: 700 }}>
            <div style={{ color: INK }}>TOTAL</div>
            <div style={{ color: ACCENT }}>{`OMR ${omr(d.total)}`}</div>
          </div>
        </div>
      </div>
    </div>
  );
}


const HEADERS = { "Cache-Control": "public, max-age=86400, s-maxage=86400" };

/** The tall receipt (review screen + receipt page). */
export function fullReceiptImage(d: ReceiptData) {
  const f = full(d);
  return new ImageResponse(f.node, { width: 800, height: f.height, headers: HEADERS });
}

/** The 1200×630 summary card used as the WhatsApp link preview. */
export function cardReceiptImage(d: ReceiptData) {
  return new ImageResponse(card(d), { width: 1200, height: 630, headers: HEADERS });
}
