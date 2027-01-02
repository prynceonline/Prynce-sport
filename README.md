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

## PSS flagship homepage and cinema baseline

The current PSS feature branch adds the following interface and quality improvements:

- Four image-led sport discovery cards for football, basketball, tennis and rugby / additional sports, using attributed Wikimedia Commons photographs.
- Fixture cards render team crests supplied by the selected match-data source, with initials fallback when a crest is missing, and link to the official broadcaster directory.
- The current built-in OpenLigaDB fixture adapter is football-focused. Basketball and tennis are shown as discovery destinations until their own supported data feeds are integrated.
- The cinema broadcaster grid supports keyboard / Android TV directional navigation and visible focus states.
- The video element uses `preload="none"`; video is requested only after a user action.
- Shaka Player and HLS.js remain available for compatible, authorised HLS / DASH sources.

### Quality checks

Run locally with Node.js 24 or later:

```sh
node --check frontend/app.js
node --check frontend/player.js
node scripts/qa.mjs
```

The dependency-free QA script checks homepage artwork, broadcaster and provider-card counts, unique IDs, attribution, team-crest rendering, safe DOM construction, responsive styles, player support and TV remote navigation. GitHub Actions runs the same checks on branch pushes and pull requests.

### Broadcast rights

PRYNCE SPORT links to or plays broadcasts only where the broadcaster or rights holder authorises access. It does not bypass subscriptions, DRM, logins, geographic restrictions or other access controls. A broadcaster page loading is not proof that live video playback has started.


## One-tap fan controls

- The homepage primary action and first photo card open `live.html?play=sportytv#watch-title`, which requests the official SportyTV public live embed only after the visitor chooses PLAY.
- Opening `live.html` normally keeps the video unloaded until the visitor presses the channel's load control, preserving mobile data.
- The big-screen SportyTV card is a clearly labelled PLAY control and opens the same official preview inside the existing player.
- Home, Watch, Matches and Big screen remain available from the persistent quick-access dock on the homepage, live page and player.
- A broadcaster page or iframe loading is not proof that a live match is playing; actual video playback is confirmed only by the media element's playing event.
- The official destination may have no active event, may block embedding, or may limit availability by territory. No paid access, DRM or regional restriction is bypassed.

The static QA script checks 62 markup and behavior invariants. Playwright covers the homepage one-tap route, big-screen SportyTV PLAY control, fixture data, channel filters, remote focus and published Wix pages.
