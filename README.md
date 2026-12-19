# Christening photo share for Juliana Masicap

Guests scan a QR card, upload photos/videos (optional name + message), and everyone sees a live feed with likes.

## Deploy on Vercel
1. Push this folder to a GitHub repo → Vercel → **Add New Project** → import it.
2. After the first deploy: project → **Storage** → **Create → Blob** (make it a *Public* store) → connect to the project. This adds `BLOB_READ_WRITE_TOKEN`.
3. **Settings → Environment Variables**: set `NEXT_PUBLIC_COUPLE` and `NEXT_PUBLIC_DATE` (e.g. `Juliana Masicap`, `December 20, 2026` (optional)). Redeploy.
4. Optional: drop a photo at `public/hero.jpg` for the cover background.
5. Open `/qr` on your live domain to print the table card.

Or via CLI: `npm i -g vercel && vercel && vercel blob create-store` then `vercel env pull .env.local` for local dev.

## Local dev
`npm install && npm run dev` (needs `BLOB_READ_WRITE_TOKEN` in `.env.local`).
