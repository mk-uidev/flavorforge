"use client";

import { useEffect, useState } from "react";
import { renderReceipt, type ReceiptData } from "./receipt";
import { waLink } from "./format";

/** Pre-renders the receipt PNG so sharing can happen straight inside the tap. */
export function useReceiptBlob(data: ReceiptData) {
  const [blob, setBlob] = useState<Blob | null>(null);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      renderReceipt(data).then((b) => live && setBlob(b)).catch(() => live && setBlob(null));
    }, 150);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [data]);
  return blob;
}

/** Phones: share sheet with the image. Desktop: save the image and open the chat with text. */
export async function sendReceipt(blob: Blob | null, caption: string, text: string, filename: string) {
  const file = blob && new File([blob], filename, { type: "image/png" });
  if (file && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: caption });
      return;
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
    }
  }
  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  window.open(waLink(text), "_blank", "noopener,noreferrer");
}
