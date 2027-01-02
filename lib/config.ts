// Business details used across the app. Change them here.

// NEXT_PUBLIC_ so the browser can build the wa.me links. It is baked in at build time: redeploy after changing it.
const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "") || "96892475647";

export const SITE = {
  name: "Flavor Forge",
  tagline: "where spices meet perfection",
  // WhatsApp number that receives orders. Set NEXT_PUBLIC_WHATSAPP_NUMBER (country code + digits, Oman = 968).
  whatsapp: WHATSAPP,
  whatsappDisplay: WHATSAPP.startsWith("968") ? WHATSAPP.slice(3) : WHATSAPP, // shown without the Oman code
  pickup: "Baith Al Baranada, Mutrah",
  mapUrl: "https://maps.google.com/?q=Bait+Al+Baranda+Muttrah",
  // Prices are stored in baisa (1 OMR = 1000 baisa)
  fryChargePerPack: 500,
  // Pickup time slots (24h clock, 15 = 3 PM). Change opening hours here.
  pickupOpen: 10,
  pickupClose: 21,
  slotMinutes: 30,
  // Catering estimate defaults
  defaultGuests: 10,
  minGuests: 10, // smallest catering order
  maxGuests: 1000,
};
