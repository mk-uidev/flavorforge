import { SITE } from "./config";

/** 1200 baisa → "1.200" */
export const omr = (baisa: number) => (baisa / 1000).toFixed(3);

/** "18:30" → "6:30 PM" */
export const time12 = (t: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** Tomorrow's date as YYYY-MM-DD in the visitor's local time */
export const tomorrowISO = () => {
  const t = new Date(Date.now() + 86400000);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
};

export const waLink = (text?: string) =>
  `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
