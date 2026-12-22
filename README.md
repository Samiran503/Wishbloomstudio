# WishBloom Studio

A little place where every birthday becomes special — featuring a personalized Birthday Card Maker (photo upload, drag/zoom/crop editing, custom templates, fonts, colors, PNG download, and WhatsApp sharing), curated birthday wishes, interactive digital gifts, and celebratory surprises.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Production Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

No backend, database, or environment variables are required.

### Option 1: GitHub + Vercel Dashboard (Recommended)
1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel auto-detects `vercel.json` and Vite:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**.

### Option 2: Vercel CLI
```bash
npm i -g vercel
vercel
vercel --prod
```
