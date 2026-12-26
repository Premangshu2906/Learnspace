# Learnspace — Personal Course Tracker (JUST MADE FOR MY TRACKING USE)

A responsive React + Vite app for organising YouTube playlists into courses and tracking lesson completion, streaks and daily learning activity.

## Features

- Multiple YouTube playlist courses
- Imports playlist video titles and IDs through YouTube Data API v3 (including paginated playlists)
- Embedded video player with a direct YouTube link
- Per-video completion toggles and course progress
- Daily activity heatmap, current streak and longest streak
- Browser-local persistence with `localStorage`
- JSON backup export and restore
- Light and dark themes
- Responsive layout for desktop, tablet and mobile

## 1. Run locally

Install Node.js 20 or newer, then:

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite.

## 2. Enable playlist importing

The app needs a YouTube Data API v3 key to retrieve playlist video titles and IDs.

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create/select a project and enable **YouTube Data API v3**.
3. Create an API key.
4. Restrict the key to YouTube Data API v3. For a browser key, add HTTP referrer restrictions for your localhost and deployed domain.
5. Put the key in `.env`:

```env
VITE_YOUTUBE_API_KEY=YOUR_API_KEY
```

6. Restart the dev server.

The key is used client-side because this is a static frontend. A browser API key is visible to users; restrict it by API and allowed website referrers. For a public production app with stronger key protection, move playlist fetching to a small serverless function and keep the key server-side.

The seeded DSA course starts with your playlist URL. After adding the API key, the easiest way to populate its lessons is to delete the empty starter card and import the same playlist from **Add course**. (The seeded card is deliberately not populated with guessed titles.)

## 3. Build and deploy

```bash
npm run build
npm run preview
```

Deploy the generated `dist/` folder to Vercel, Netlify, Cloudflare Pages, or GitHub Pages. For Vercel/Netlify, set `VITE_YOUTUBE_API_KEY` in the project's environment variables before building.

## 4. Tracking and privacy

Completion state, courses, activity history and theme are saved in this browser's `localStorage`. They are not sent to YouTube or a separate tracking service. This means:

- Refreshing or reopening the app in the same browser profile preserves progress.
- Different browsers/devices do **not** share progress automatically.
- Clearing site data or browser storage can remove progress. Use **Settings → Export backup** regularly.
- YouTube is contacted only to fetch playlist metadata and to play videos in the embedded player.

For cross-device sync, add authentication and a database (for example Supabase). This project intentionally ships as a private, app-local tracker without requiring an account or backend.

## 5. Push to GitHub

```bash
git init
git add .
git commit -m "Build Learnspace course tracker"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/learnspace.git
git push -u origin main
```

Do not commit `.env`; it is ignored by `.gitignore`.
