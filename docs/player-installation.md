# PRYNCE SPORT player installation

The deployment workflow installs Shaka Player 5.4.0 from the official npm package and copies its UI build and stylesheet into the published site's local `frontend/vendor/` directory.

- JavaScript: `frontend/vendor/shaka-player.ui.js`
- Styles: `frontend/vendor/controls.min.css`
- Licence: Apache-2.0, copied to `frontend/vendor/SHAKA-PLAYER-LICENSE.txt`
- Upstream: https://github.com/shaka-project/shaka-player

The player supports compatible HLS and MPEG-DASH streams subject to browser, codec, manifest, CORS and broadcaster access requirements. It accepts only broadcaster-authorised URLs. It does not bypass DRM, subscriptions, logins or geo-restrictions.

The local Shaka assets are included in the PWA shell cache. The app interface can reopen offline after a successful visit, but live video and match data still require an internet connection.
