# PRYNCE SPORT

**A global sports discovery platform built for fans in Ghana and around the world.**

PRYNCE SPORT helps fans discover fixtures, live match status, leagues, competitions, teams and legitimate free-to-watch broadcasts from one place.

> **Broadcasting principle:** PRYNCE SPORT links to or plays broadcasts only where the broadcaster or rights holder authorises free access. It does not bypass subscriptions, DRM, geo-restrictions, account controls or other access restrictions. A match is not labelled free-to-watch unless its source and access terms have been checked.

## Product goals

- Discover football and, later, other sports across countries and competitions.
- Browse by country, league, competition, club and date.
- See fixtures, kick-off times, live status and final scores from reliable data providers.
- Show verified, authorised free broadcast options where available.
- Provide a responsive player for supported HLS/DASH streams, with adaptive quality and low-data controls.
- Let fans follow teams and competitions.
- Include Ghanaian competitions and broadcasters alongside international coverage.
- Monitor source health and clearly label unavailable, expired or unverified links.

## Delivery phases

1. **Foundation:** responsive interface, project structure, data contracts and documentation.
2. **Match data:** connect reliable fixture, score and competition data providers; document coverage and limits.
3. **Broadcast directory:** verify official free-to-air and otherwise authorised sources, territories and terms.
4. **Playback:** integrate Shaka Player / HLS.js for compatible, authorised streams; add quality and error handling.
5. **Ghana launch:** validate Ghana Premier League and other locally relevant competitions and sources.
6. **Global expansion:** expand competition coverage, favourites, notifications and additional sports.
7. **Operations:** automated source checks, monitoring, security, accessibility and performance tests.

## Proposed open-source stack

- **Frontend:** semantic HTML, CSS and JavaScript (keep the first build lightweight).
- **Playback:** Shaka Player and HLS.js, subject to stream format and browser support.
- **Media processing:** FFmpeg only for media the project is authorised to process.
- **Backend/data:** Supabase (Postgres, Edge Functions and scheduled jobs).
- **Discovery/research:** SearXNG and official league, club and broadcaster sources.
- **Source control/automation:** GitHub and open-source CI.

Provider selection must be based on current licensing, reliability, coverage, pricing and permitted use. Open datasets can help with fixtures but do not provide broadcast rights.

## Repository layout

```
.
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── backend/
│   └── README.md
├── database/
│   └── README.md
├── docs/
│   ├── architecture.md
│   └── broadcast-policy.md
├── tests/
│   └── README.md
├── .gitignore
└── README.md
```

## Current status

This repository is the project foundation. Live match feeds, broadcast availability, playback and production deployment are **not yet connected or verified**. Do not represent sample content as live data.

## Contributing

Use small, reviewable changes. Preserve working features and data. Document provider attribution, coverage, licensing and limitations. Test on mobile as well as desktop before describing a feature as ready.
