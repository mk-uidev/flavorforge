"use client";

import { useState } from "react";
import { SITE } from "@/lib/config";
import { waLink } from "@/lib/format";
import { PinIcon, WhatsAppIcon } from "./icons";
import MenuView from "./MenuView";
import EstimateView from "./EstimateView";
import { MenuProvider } from "./MenuContext";
import type { Category } from "@/lib/menu";

type Mode = "menu" | "estimate";

export default function MenuApp({ menu }: { menu: Category[] }) {
  const [mode, setMode] = useState<Mode>("menu");

  return (
    <MenuProvider menu={menu}>
    <div className="app">
      <header className="topbar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt={`${SITE.name} — ${SITE.tagline}`} className="logo" />
        <div className="topbar-actions">
          <a href={SITE.mapUrl} target="_blank" rel="noopener noreferrer" className="round-btn" aria-label="Pickup location on map">
            <PinIcon />
          </a>
          <a href={waLink()} target="_blank" rel="noopener noreferrer" className="round-btn round-btn--wa" aria-label="Chat on WhatsApp">
            <WhatsAppIcon />
          </a>
        </div>
      </header>

      <div className="switch" role="tablist" aria-label="Choose view">
        <button role="tab" aria-selected={mode === "menu"} className={mode === "menu" ? "on" : ""} onClick={() => setMode("menu")}>
          Menu
        </button>
        <button role="tab" aria-selected={mode === "estimate"} className={mode === "estimate" ? "on" : ""} onClick={() => setMode("estimate")}>
          Catering
        </button>
      </div>

      {/* Both views stay mounted so the cart and estimate are kept when switching */}
      <div hidden={mode !== "menu"}>
        <MenuView active={mode === "menu"} />
      </div>
      <div hidden={mode !== "estimate"}>
        <EstimateView active={mode === "estimate"} />
      </div>
    </div>
    </MenuProvider>
  );
}
