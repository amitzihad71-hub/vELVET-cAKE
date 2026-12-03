# Velvet Cocoa — Artisanal Chocolate Cakes

Interactive 118-frame scroll-driven showcase and landing page for **Velvet Cocoa** (*The taste of Bangladesh*).

## Project Structure

- `index.html` — Scroll animation stage (`#scroll-stage`), transparent navigation bar, and Sweet Cocoa editorial/menu/story/reviews sections.
- `styles.css` — Custom scroll-stage styling, adaptive transparent navbar states, and layout rules.
- `app.js` — Priority frame preloader, HiDPI HTML5 `<canvas>` frame renderer, 30% intro fade-out choreography, interactive scrubber HUD, and navbar scroll spy.
- `frames/` — 118 sequential `1920×1080` JPEG frames (`ezgif-frame-001.jpg` to `ezgif-frame-118.jpg`).
- `vercel.json` — Static Vercel configuration with clean URLs and immutable CDN cache headers for `/frames/*`.
- `server.ps1` — Optional zero-dependency local PowerShell HTTP server for Windows preview.

## Local Preview (Windows)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1 -Port 8765
```

Then open `http://localhost:8765/`.

## Deploy on Vercel

This is a static site with zero build dependencies:

1. Import the GitHub repository in the [Vercel Dashboard](https://vercel.com/new) and set **Framework Preset** to **Other** (Output Directory: `.`).
2. Or deploy from CLI:
   ```bash
   npx vercel --prod
   ```
