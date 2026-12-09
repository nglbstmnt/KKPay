# KKPay

**Walang palibre dito.** KKB (Kanya-Kanyang Bayad) with a button: scan a resibo, split it, and see who pays whom.

## Features

- **Free receipt scan.** Snap, upload, drag in or paste (Ctrl+V) a photo. [Tesseract.js](https://github.com/naptha/tesseract.js) reads it in the browser, so there's no server and no per-scan cost. Every item stays editable.
- **Three ways to split.** Pantay (equal), By item (pick who shares each item), or Custom % (sliders that always total 100%).
- **Who paid what.** Mark one or more main payers, or pick who paid for a specific item. Service charge and tip follow each item.
- **Singilan.** The fewest transfers that settle the bill, with a warning when payments don't match the total.
- **Share it.** Copy a text breakdown or save a receipt-style PNG for the GC.

## Getting started

Requires Node.js 22.6 or newer.

```bash
npm install
npm run dev       # http://localhost:3000
npm test          # split math and receipt parser tests (node:test)
npm run typecheck
npm run build
```

## Project structure

```
src/
  app/                 Next.js App Router: layout, landing page, global styles
  components/
    Logo.tsx           Hati twins mark and KKPay lockup
    splitter/          Client components for the live splitter (Resibo, Barkada, Singilan, photo dialog)
  lib/
    split/             Pure, tested domain logic: reducer, allocation, payments, settlement, summary
    receipt/           OCR text parsing (tested) and the Tesseract.js scanner
    photo/             Canvas renderer for the shareable receipt photo
    brand.ts           Brand colours and avatar helpers
public/hati-mark.svg   Logo mark, also used as the favicon
```

All money math runs in whole centavos with largest-remainder rounding, so shares always add up to the exact total.

## Brand

Colours, type and voice follow the KKPay Brand Kit v2: Gabi ng Singilan `#17142A`, Bayad Na! Green `#B8F25C` (money coming back), Utang Pink `#FF5C8A` (amounts owed), Kuripot Gold `#FFD23F`, Resibo White `#FFF8E7`. Fonts are Bricolage Grotesque, Inter and JetBrains Mono.
