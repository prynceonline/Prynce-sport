# PRYNCE SPORT player installation

## Player engine

The static website integrates Shaka Player UI from the official Shaka project, pinned to version 5.3.9 through jsDelivr:

- JavaScript: `https://cdn.jsdelivr.net/npm/shaka-player@5.3.9/dist/shaka-player.ui.js`
- Styles: `https://cdn.jsdelivr.net/npm/shaka-player@5.3.9/dist/controls.min.css`
- Project: https://github.com/shaka-project/shaka-player
- Licence: Apache-2.0
- Supported adaptive formats: HLS and MPEG-DASH, subject to browser, codec, manifest, CORS and source requirements.

## Website files

- `frontend/player.html`: standalone responsive player screen.
- `frontend/player.css`: PRYNCE purple player styling and mobile layout.
- `frontend/player.js`: player setup, manifest loading, error handling and stop control.

## Use

Open `frontend/player.html` through a web server or deployed HTTPS website. Paste a broadcaster-provided HLS (.m3u8) or DASH (.mpd) URL that the viewer is authorised to access. The player does not discover channels, provide stream URLs, unlock DRM, bypass subscriptions or defeat geo-restrictions. Official broadcaster cards open SportyTV, FIFA+ on DAZN and OneFootball directly.

## Deployment

This repository's frontend is static. Publishing the code to GitHub does not itself install software on a user's phone or publish a production website. Deploy the repository's `frontend/` directory to an authorised static host (for example GitHub Pages, Cloudflare Pages or an existing Wix hosting integration) and configure the domain/HTTPS. Validate playback using a rights-cleared test stream and the target browser before announcing the player as production-ready.

## Performance

The player library is loaded from a CDN, so the first visit requires internet access to fetch it. Do not preload video segments. Playback bitrate and mobile data consumption are controlled by the source and player adaptation. Test on low-end Android devices and limited data connections.
