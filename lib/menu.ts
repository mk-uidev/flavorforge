// ─────────────────────────────────────────────────────────────
// MENU — edit items and prices here.
// Prices are in baisa: 1200 = OMR 1.200
// `pack: true` categories are frozen snacks sold in packs of 15.
// ─────────────────────────────────────────────────────────────

export type MenuItem = {
  id: string;
  name: string;
  sub?: string;
  price: number;
  pack: boolean;
  full: string;
};

export type Category = {
  id: string;
  name: string;
  pack: boolean;
  items: MenuItem[];
};

type Row = [name: string, sub: string, price: number];

const raw: { id: string; name: string; pack: boolean; items: Row[] }[] = [
  {
    id: "samosa",
    name: "Samosa",
    pack: true,
    items: [
      ["Aloo samosa", "", 1200],
      ["Chinese chicken", "samosa", 1500],
      ["Cheddar cheese", "samosa", 1800],
      ["Chicken cheese", "samosa", 2000],
      ["Chinese chicken cheese", "samosa", 2000],
      ["Pizza samosa", "", 2000],
      ["Kheema samosa", "", 2500],
    ],
  },
  {
    id: "kabab",
    name: "Kabab",
    pack: true,
    items: [
      ["Chicken shami", "kabab", 2500],
      ["Beef shami", "kabab", 3500],
      ["Kaccha kheema", "kabab", 4000],
    ],
  },
  {
    id: "cutlets",
    name: "Cutlets",
    pack: true,
    items: [
      ["Chicken potato", "cutlets", 2500],
      ["Chicken tandoori potato", "cutlets", 2800],
      ["Chicken Russian", "cutlets", 3000],
    ],
  },
  {
    id: "other",
    name: "Other",
    pack: true,
    items: [
      ["Chicken Cheese Mayo", "parcel", 3500],
      ["Chicken Spring", "roll", 3500],
    ],
  },
  {
    id: "curry",
    name: "Curry",
    pack: false,
    items: [
      ["Chicken Salan", "", 600],
      ["Butter chicken", "", 700],
      ["White chicken", "", 800],
      ["Chicken korma", "", 800],
      ["Green Chicken", "", 800],
      ["Methi Chicken", "", 800],
      ["Chicken Seekh Masala", "", 800],
    ],
  },
  {
    id: "chinese",
    name: "Chinese",
    pack: false,
    items: [
      ["Chicken Fried Rice", "", 1000],
      ["Chicken Schezwan Rice", "", 1100],
      ["Veg Manchurian", "", 1200],
      ["Chicken Schezwan Triple Fried Rice", "with gravy", 1300],
      ["Chicken Crispy", "", 1500],
      ["Chicken Manchurian", "", 1600],
    ],
  },
  {
    id: "rice",
    name: "Rice",
    pack: false,
    items: [
      ["Chicken Biryani", "", 1000],
      ["Chicken Tikka Biryani", "", 1100],
      ["Masoor Pulav", "", 750],
    ],
  },
];

export const MENU: Category[] = raw.map((c) => ({
  ...c,
  items: c.items.map(([name, sub, price], i) => ({
    id: `${c.id}-${i}`,
    name,
    sub: sub || undefined,
    price,
    pack: c.pack,
    full: sub ? `${name} ${sub}` : name,
  })),
}));

export const ALL_ITEMS: MenuItem[] = MENU.flatMap((c) => c.items);
