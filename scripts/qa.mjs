import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Script } from "node:vm";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const [home, styles, app, player, playerCss, playerJs, credits] = await Promise.all([
  read("frontend/index.html"), read("frontend/styles.css"), read("frontend/app.js"),
  read("frontend/player.html"), read("frontend/player.css"), read("frontend/player.js"),
  read("frontend/artwork-credits.html")
]);
const count = (source, pattern) => (source.match(pattern) || []).length;
const ids = [...home.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(ids.length, new Set(ids).size, "homepage IDs must be unique");
assert.ok(home.includes('id="home-sportytv-frame"') && home.includes("live_stream?channel=UCwu87p766uwEyzG1p8dEMlg"), "homepage must open on SportyTV's official live TV player");
assert.ok(home.includes("live_stream?channel=UCwu87p766uwEyzG1p8dEMlg"), "homepage must request SportyTV's official live channel on first open");
assert.ok(home.includes("play.google.com/store/apps/details?id=com.sporty.android"), "homepage must link to the official SportyTV app for region-available live streams");
assert.ok(home.includes('currentMode="live"') && home.includes("!playbackStarted") && home.includes('loadFeed("live")'), "homepage must start with the official live channel and fall back only if playback does not start");
assert.ok(home.includes("if(window.YT&&window.YT.Player){attachYoutubePlayer();return;}\n  if(apiRequested)return;"), "player API must reattach after channel changes");
assert.ok(home.includes('id="home-match-cards"'), "live match shelf must sit on the homepage");
assert.ok(home.includes('class="home-tv-switch"'), "channel controls must stay on the homepage");
assert.ok(home.includes('data-home-mode="highlights"') && home.includes("SPORTYTV HIGHLIGHTS"), "viewer must be able to play SportyTV highlights in the homepage player");
assert.ok(home.indexOf('class="home-live-matches"') < home.indexOf('class="home-tv-switch"'), "provider-confirmed live matches must appear immediately below the homepage player, before channel options");
assert.ok(home.includes('if(!window.YT||!window.YT.Player||player)return;'), "YouTube API callbacks must not attach duplicate players");
assert.ok(home.includes('if(mode==="live")fallbackUsed=false;'), "manual SportyTV live retries must reset the automatic highlights fallback");
assert.ok(home.includes('id="home-fullscreen"') && home.includes("requestFullscreen"), "viewer must offer a full-screen player control");
assert.ok(home.includes('id="home-refresh-matches"') && app.includes("prynce:refresh-matches"), "viewer must offer a one-tap live match refresh");
assert.ok(home.includes("home-live-matches") && home.indexOf("home-live-matches") < home.indexOf("home-tv-switch"), "live games must appear immediately below the player, before channel controls");
assert.ok(!home.includes("fan-access-dock") && !home.includes("sports-footer"), "homepage must not show navigation dock or decorative footer");
assert.ok(home.includes("home-premium-sports") && home.includes("SUPERSPORT BLITZ AFRICA") && home.includes("SUPERSPORT LALIGA AFRICA") && home.includes("SUPERSPORT KICKOFF") && home.includes("SUPERSPORT AFRICA"), "homepage must show the official Ghana SuperSport channel lineup");
assert.ok(home.includes("now.dstv.com/livetv/play/") && home.includes("SUBSCRIBER ACCESS"), "SuperSport channel cards must link to official authenticated DStv Stream playback");
assert.ok(!home.includes("home-watch-actions"), "homepage must not show obsolete watch-action controls");
assert.equal(count(home, /<section\b/g), 3, "homepage must contain the player, official SuperSport shelf and live-games sections");
assert.ok(app.includes('match.status === "Live"') && app.includes('const featured = live.slice(0, 6)') && app.includes("NO PROVIDER-CONFIRMED LIVE MATCHES"), "homepage live shelf must contain only provider-confirmed live games");
assert.ok(app.includes("teamIconUrl") && app.includes("home-team-art"), "live match cards must use provider-supplied team crests");
assert.ok(app.includes("liveLeagueSet = availableLeagues.slice(0, 36)") && app.includes('const priority = ["pl", "ucl", "bl1"'), "homepage must prioritise major competitions and query multiple football competitions");
assert.ok(app.includes("Promise.allSettled"), "failed competition feeds must not prevent other live feeds loading");
assert.ok(app.includes('document.visibilityState === "visible"'), "live scores must refresh only while the app is visible");
assert.ok(styles.includes(".home-tv-stage:fullscreen") && styles.includes(".home-match-tools"), "compact theatre and match controls must be styled");
assert.ok(player.includes('class="channel-choice') && playerJs.includes("Android TV / keyboard remote navigation"), "existing big-screen player and remote support must remain");
assert.ok(playerCss.includes(".channel-card-art"), "existing broadcaster artwork must remain");
assert.ok(credits.includes("CC BY-SA 4.0"), "photography credits must remain");
const scripts = [...home.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1, "homepage must have one controlled inline player script");
assert.doesNotThrow(() => new Script(scripts[0][1]), "homepage inline player script must parse");
console.log("PRYNCE SPORT focused live-screen QA passed.");

assert.ok(home.includes("maxtv:{src:youtube(\"live_stream?channel=\"+maxChannel)"), "MAX TV live must use its verified YouTube channel in the homepage player, not a third-party-blocked webpage iframe");
assert.ok(home.includes("maxsports:{src:youtube(maxSportsVideo)"), "MAX Sports fallback must load the exact verified football match highlight");
assert.ok(home.includes("if(mode===\"maxtv\")playbackTimer=setTimeout") && home.includes("fallbackToMaxSports"), "MAX TV live must automatically fall back to official sports highlights if no live stream starts");
assert.ok(home.includes("OPEN VERIFIED MAX TV LIVE") && home.includes("max.com.gh/tv/"), "MAX TV must retain direct links to verified official destinations");
assert.ok(styles.includes(".sports-home .home-match-matchup b{color:#f2eaff") && styles.includes(".sports-home .home-live-matches h2{color:#fff"), "homepage match text and headings must remain readable on dark backgrounds");

const serviceWorker = await read("frontend/service-worker.js");
assert.ok(serviceWorker.includes("prynce-sport-shell-v9"), "service worker must refresh the cached homepage after the MAX TV repair");
assert.ok(home.includes("psl-max-tv-repair-14"), "homepage must bust the stale mobile stylesheet cache");

assert.ok(home.includes('maxsports:{src:youtube(maxSportsVideo)') && home.includes('maxSportsVideo="tAVzcXVQ-tA"'), "MAX Sports fallback must play the exact verified football highlight, not an unrestricted mixed-content playlist");
assert.ok(home.includes("This is a recorded highlight, not a live match."), "MAX Sports fallback must clearly distinguish highlights from live broadcasts");
assert.ok(home.includes("psl-max-tv-repair-14"), "homepage must refresh the exact-match highlight player assets");
assert.ok(serviceWorker.includes("prynce-sport-shell-v9"), "service worker must refresh cached app files after the MAX Sports content correction");
