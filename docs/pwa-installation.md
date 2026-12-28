# PRYNCE SPORT installable web app

PRYNCE SPORT is packaged as a Progressive Web App (PWA), so supported Android browsers can install it from the deployed HTTPS website to the device home screen.

## Included
- `manifest.webmanifest` with app name, scope, display mode, theme and icon.
- `sw.js` service worker caches the static application shell for repeat visits and offline navigation.
- `pwa.js` registers the worker and handles the browser's install prompt.
- `icons/icon.svg` application icon.
- The homepage and player both link to the same installed web app.

## Install on Android
1. Deploy the site to GitHub Pages or another HTTPS host.
2. Open the published website in current Google Chrome on Android.
3. Tap the Install PRYNCE SPORT button when it appears. If it does not appear, use Chrome's menu and choose Install app or Add to Home screen.
4. Confirm the installation prompt.

## Important limits
A PWA is an installable website, not a signed Android APK and not a Google Play Store release. A native APK/AAB requires a separate Android build, signing key, testing and distribution workflow. The service worker caches the website shell only; it does not cache live sports video or third-party broadcaster streams. Live sports video and external match data require network access. The player library is bundled with the published website. Browser support and install prompts vary by device.

## Deployment
GitHub Pages must be configured to use GitHub Actions as its publishing source. The deployment workflow publishes the `frontend/` directory after changes are merged into the repository's default branch.
