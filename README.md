# Flavor Forge — digital menu & catering estimate

A mobile-first Next.js app for Flavor Forge: browse the menu, add dishes to an order,
work out a catering estimate, and send everything to the kitchen on WhatsApp.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000 (or open it on your phone using your computer's IP address).

## Change the menu or prices

Edit **`lib/menu.ts`**. Prices are in baisa — `1200` means OMR 1.200.
Each row is `["Name", "small line under the name", price]`.

## Change phone number, pickup place, frying charge

Edit **`lib/config.ts`**.

## Change pictures or logo

Replace the files in **`public/`** (`logo.svg`, `images/biryani.png`, `images/samosa.png`),
keeping the same file names. Banner text is in `components/Hero.tsx`.

## Put it online (Vercel, free)

1. Upload this folder to a GitHub repository.
2. Go to https://vercel.com, sign in with GitHub, click **Add New → Project** and pick the repository.
3. Click **Deploy**. Vercel gives you a link like `flavor-forge.vercel.app`.
4. Optional: add your own domain under **Project → Settings → Domains**.

## Project layout

```
app/            page, layout and all styles (globals.css)
components/     MenuApp (switch), MenuView, OrderSheet, EstimateView, Hero, icons
lib/            menu.ts (dishes), config.ts (business details), format.ts (helpers)
public/         logo and images
```
