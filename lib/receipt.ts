import { SITE } from "./config";
import { dayPart, omr, time12 } from "./format";

export type ReceiptData = {
  items: { qty: number; label: string; line: number }[];
  subtotal: number;
  fryCost: number;
  total: number;
  fryChoice?: "fried" | "frozen";
  name?: string;
  date?: string;
  time?: string;
  /** "catering" shows the guest count and event labels */
  kind?: "order" | "catering";
  guests?: number;
};

const W = 720;
const PAD = 48;
const FONT = `Rubik, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;
const INK = "#1b1b1f";
const MUTED = "#6f6f78";
const ACCENT = "#ff8a1f";
const PAPER = "#fffdf8";

/** Greedy word-wrap for canvas text. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

function draw(ctx: CanvasRenderingContext2D, d: ReceiptData, height: number, dry: boolean) {
  let y = 0;
  const set = (size: number, weight = 400, color = INK, align: CanvasTextAlign = "left") => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
  };
  const text = (s: string, x: number, yy: number) => !dry && ctx.fillText(s, x, yy);
  const dashed = (yy: number) => {
    if (dry) return;
    ctx.save();
    ctx.strokeStyle = "#cfcac0";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(PAD, yy);
    ctx.lineTo(W - PAD, yy);
    ctx.stroke();
    ctx.restore();
  };
  const row = (left: string, right: string, size = 26, weight = 400, color = INK, rightColor = color) => {
    set(size, weight, color);
    text(left, PAD, y);
    set(size, weight, rightColor, "right");
    text(right, W - PAD, y);
  };

  if (!dry) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, height);
  }

  y = 90;
  set(44, 700, INK, "center");
  text(SITE.name, W / 2, y);
  y += 38;
  set(22, 400, MUTED, "center");
  text(SITE.tagline, W / 2, y);
  y += 56;
  set(24, 600, ACCENT, "center");
  text(d.kind === "catering" ? "CATERING ORDER" : "ORDER RECEIPT", W / 2, y);
  y += 32;
  dashed(y);
  y += 46;

  const meta: [string, string][] = [];
  if (d.name) meta.push(["Name", d.name]);
  if (d.kind === "catering" && d.guests) meta.push(["Guests", String(d.guests)]);
  const when = d.kind === "catering" ? "Event" : "Pickup";
  if (d.date) meta.push([`${when} date`, d.date]);
  if (d.time) meta.push([`${when} time`, `${time12(d.time)} · ${dayPart(d.time)}`]);
  meta.push(["Pickup at", SITE.pickup]);
  for (const [k, v] of meta) {
    set(24, 400, MUTED);
    text(k, PAD, y);
    set(24, 500, INK, "right");
    text(v, W - PAD, y);
    y += 40;
  }
  y += 2;
  dashed(y);
  y += 46;

  // Items
  const qtyX = PAD;
  const nameX = PAD + 70;
  const priceX = W - PAD;
  set(26, 600);
  for (const it of d.items) {
    set(26, 700, ACCENT);
    text(`${it.qty}×`, qtyX, y);
    set(26, 500, INK);
    const nameLines = wrap(ctx, it.label, priceX - nameX - 150);
    set(26, 700, ACCENT, "right");
    text(omr(it.line), priceX, y);
    set(26, 500, INK);
    nameLines.forEach((ln, i) => text(ln, nameX, y + i * 34));
    y += nameLines.length * 34 + 16;
  }
  if (d.fryChoice) {
    set(22, 400, MUTED);
    text(d.fryChoice === "fried" ? "Frying: fried for you" : "Frying: frozen, ready to fry", nameX, y);
    y += 20;
  }

  y += 8;
  dashed(y);
  y += 46;

  row("Items", `OMR ${omr(d.subtotal)}`, 26, 600, MUTED, ACCENT);
  y += 42;
  if (d.fryCost > 0) {
    row("Frying", `OMR ${omr(d.fryCost)}`, 26, 600, MUTED, ACCENT);
    y += 42;
  }
  y += 8;
  if (!dry) {
    ctx.fillStyle = "#fff1e0";
    ctx.beginPath();
    ctx.roundRect(PAD - 16, y - 40, W - PAD * 2 + 32, 72, 16);
    ctx.fill();
  }
  row("TOTAL", `OMR ${omr(d.total)}`, 34, 700, INK, ACCENT);
  y += 78;

  dashed(y);
  y += 50;
  set(26, 600, INK, "center");
  text("Thank you!", W / 2, y);
  y += 38;
  set(21, 400, MUTED, "center");
  text(`Pickup: ${SITE.pickup}`, W / 2, y);
  y += 32;
  text(`WhatsApp ${SITE.whatsappDisplay}  ·  1 day's notice needed`, W / 2, y);
  y += 56;
  return y;
}

/** Renders the order as a receipt-style PNG (client only). */
export async function renderReceipt(d: ReceiptData): Promise<Blob> {
  try {
    await document.fonts?.load(`600 26px Rubik`);
  } catch {}
  const scale = 2;
  const probe = document.createElement("canvas").getContext("2d")!;
  const height = draw(probe, d, 0, true);

  // Draw the receipt itself, then place it on a softly coloured backdrop with a margin.
  const paper = document.createElement("canvas");
  paper.width = W * scale;
  paper.height = height * scale;
  const pctx = paper.getContext("2d")!;
  pctx.scale(scale, scale);
  draw(pctx, d, height, false);

  const M = 40; // space around the receipt
  const canvas = document.createElement("canvas");
  canvas.width = (W + M * 2) * scale;
  canvas.height = (height + M * 2) * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  const bg = ctx.createLinearGradient(0, 0, 0, height + M * 2);
  bg.addColorStop(0, "#ffb066");
  bg.addColorStop(1, "#ff8a1f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W + M * 2, height + M * 2);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  ctx.beginPath();
  ctx.roundRect(M, M, W, height, 24);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(M, M, W, height, 24);
  ctx.clip();
  ctx.drawImage(paper, M, M, W, height);
  ctx.restore();

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Receipt render failed"))), "image/png"),
  );
}
