# Scanline — React project

This is the same app, restructured as a Vite + React project with the Groq
API key moved out of the in-app Settings screen and into a `.env` file.

## Structure

```
src/
  main.jsx               entry point, router setup
  App.jsx                auth gate + sidebar layout + routes
  index.css              all original styling, unchanged
  context/
    AuthContext.jsx       in-memory login/signup (same as original — no backend)
  components/
    Sidebar.jsx
    Topbar.jsx             includes the "no API key" warning banner
    FileDropzone.jsx
    ProgressSteps.jsx
    CategoryGrid.jsx
    ListCard.jsx
  lib/
    groq.js                reads VITE_GROQ_API_KEY / VITE_GROQ_MODEL from .env
    prompts.js              all the Groq prompt templates
    pdf.js                  pdf.js text extraction
    github.js                GitHub API helpers
    codingProfiles.js        LeetCode / Codeforces / CodeChef helpers
    format.js                 score colors, verdict colors, etc.
  pages/
    AuthPage.jsx
    ResumeAnalyserPage.jsx
    ResumeVsJDPage.jsx
    GithubInsightsPage.jsx
    LinkedinInsightsPage.jsx
    CodingProfilesPage.jsx
    SettingsPage.jsx        now just shows whether a key is configured
```

## Setup

```bash
npm install
cp .env.example .env
# edit .env and set VITE_GROQ_API_KEY=gsk_...
npm run dev
```

## About the API key

Vite only exposes environment variables prefixed with `VITE_` to the
browser bundle, and it inlines them at build time. That means:

- You no longer paste the key into the UI, and it's no longer reset on
  refresh — it's read once from `.env` at build/dev-server start.
- It is **still visible** to anyone with devtools access to the running
  app, because the key ends up in the shipped JS bundle. This is the same
  practical exposure as the original in-memory approach — just stored in
  a config file instead of typed into a form.
- For a deployment used by other people (not just you locally), don't put
  a real key in `VITE_GROQ_API_KEY`. Instead, add a small backend route
  that holds the key server-side and proxies the Groq call, and point
  `src/lib/groq.js` at that route instead of `api.groq.com` directly.

`.env` is gitignored so the real key never gets committed.
