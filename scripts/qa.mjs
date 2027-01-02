import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Script } from "node:vm";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const [home, styles, player, playerCss, playerJs, appJs, credits, liveHtml, liveJs, liveCss] = await Promise.all([
  read("frontend/index.html"),
  read("frontend/styles.css"),
  read("frontend/player.html"),
  read("frontend/player.css"),
  read("frontend/player.js"),
  read("frontend/app.js"),
  read("frontend/artwork-credits.html"),
  read("frontend/live.html"),
  read("frontend/live.js"),
  read("frontend/live.css")
]);
const count = (source, pattern) => (source.match(pattern) || []).length;
const uniqueIds = (html) => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  return ids.length === new Set(ids).size;
};

assert.equal(count(home, /class="sport-launch-card"/g), 5, "homepage must have five photographic sport cards");
assert.equal(count(home, /class="sport-launch-image"/g), 5, "all sport cards must contain real image markup");
assert.ok(home.includes("upload.wikimedia.org/") && !home.includes("thumb.wikimedia.org/"), "homepage sport photography must use the working Wikimedia upload host, not the broken thumb host");
assert.ok(home.includes("All_Blacks_vs_Argentina_-_10_August_2024.jpg"), "more-sports card must use real rugby match photography");
assert.ok(!home.includes("Special:FilePath"), "homepage must not rely on redirect-style Commons file paths");
assert.ok(home.includes("app.js?v=20270102-pss-official-tv-player-5"), "homepage must cache-bust the matchday control room renderer");
assert.ok(home.includes('id="fixture-spotlight"'), "homepage must include the image-led fixture spotlight card");
assert.ok(home.includes('id="home-match-cards"') && home.includes('id="home-match-status"'), "homepage must display match cards and data status directly below the player");
assert.ok(home.indexOf('<section class="home-live-matches"') > home.indexOf('id="home-sportytv-frame"') && home.indexOf('<section class="home-live-matches"') < home.indexOf('<div class="home-tv-switch"'), "live scores must appear immediately under the homepage video before channel controls");
assert.ok(!home.includes('<nav aria-label="Main navigation"'), "homepage viewing must not require internal navigation");
assert.ok(home.includes('href="https://gpl.com.gh/watch"') && home.includes("GHANA PREMIER LEAGUE LIVE"), "homepage must provide the official Ghana Premier League live match pass destination");
assert.ok(appJs.includes("function renderHomeMatchPreview") && appJs.includes('match.matchIsRunning ? "Live"'), "homepage match cards must use provider-supplied live status and verified match data");
assert.ok(styles.includes(".home-live-matches") && styles.includes(".home-match-card"), "homepage live match cards must have responsive styling");
assert.ok(home.includes('id="quick-start"'), "homepage must include the simple fan quick-start section");
assert.ok(home.includes('href="./live.html"'), "quick-start must link to official sports destinations");
assert.ok(home.includes('href="./player.html"'), "quick-start must link to the big-screen player");
assert.ok(appJs.includes("function renderFixtureSpotlight"), "fixture spotlight must render from source-backed match data");
assert.ok(appJs.includes("Official watch availability varies"), "fixture spotlight must disclose broadcaster availability");
assert.ok(home.includes("styles.css?v=20270102-pss-home-live-match-cards-10"), "homepage must cache-bust the matchday dashboard styling");
assert.ok(home.includes("MATCHDAY CONTROL ROOM") && home.includes("id=\"match-count\"") && home.includes("data-match-view=\"finished\""), "homepage must include source-backed matchday summary and fixture filters");
assert.ok(appJs.includes("currentDate.getMonth() < 6") && appJs.includes("sportId") && appJs.includes("isTestEntry"), "competition discovery must resolve the current football season and exclude non-football/test records");
assert.ok(appJs.includes("updateMatchSummary") && appJs.includes("matchIsFinished") && appJs.includes("refreshButton?.addEventListener") && home.includes("Refresh fixtures"), "matchday dashboard must derive counts from returned match data and expose refresh");
assert.equal(count(home, /class="hero-mini-card"/g), 2, "homepage hero must show two additional real-photo sport cards");
assert.ok(home.includes("hero-photo-stack") && home.includes("Basketball_Game_TD_Garden.jpg") && home.includes("AG_23_Tennis_50.jpg"), "homepage hero stack must use real basketball and tennis photography");
assert.ok(!home.includes('alt="El Wak Stadium during a Ghana Premier League match"'), "rugby artwork must have accurate alternative text");
assert.ok(home.includes('id="global-sport-rail"') && count(home, /class="global-sport-card(?: global-sport-card-feature)?"/g) === 4, "homepage must include four image-led global competition destination cards");
assert.ok(styles.includes(".global-sport-card:focus-visible") && styles.includes("@media(max-width:440px)"), "global competition rail must have accessible focus and compact mobile layout");
assert.ok(home.includes("Basketball · data integration pending") && home.includes("Tennis · data integration pending"), "unsupported fixture feeds must not be presented as working filters");
assert.ok(home.includes("Source: OpenLigaDB public football competition and match data"), "match data scope must be disclosed");
assert.ok(uniqueIds(home), "homepage IDs must be unique");

assert.ok(player.includes('class="arena-shortcuts"') && player.includes("REMOTE READY · 6 DESTINATIONS"), "big-screen player must include a dedicated destination control desk");
assert.equal(count(player, /class="channel-choice/g), 10, "cinema must show ten broadcaster destinations");
assert.equal(count(player, /class="channel-brand-mark"/g), 10, "every broadcaster destination must have an identity mark");
assert.equal(count(player, /class="channel-card-art"/g), 10, "all broadcaster choices must use real photographic card artwork");
assert.ok(player.includes("channel-card-art") && player.includes("All_Blacks_vs_Argentina") && player.includes("Basketball_Game_TD_Garden"), "big-screen broadcaster cards must use the licensed sports photo library");
assert.equal(count(player, /<article class="provider-card(?: provider-featured)?">/g), 9, "cinema must retain nine provider cards");
assert.ok(player.includes('role="group" aria-label="Official sports broadcaster choices"'), "broadcaster grid must be labelled for assistive technology");
assert.ok(player.includes('preload="none"'), "video must not preload before user action");
assert.ok(player.includes("player.js?v=20270102-pss-mobile-screen-fix-1"), "cinema script must cache-bust channel filters");
assert.ok(player.includes("styles.css?v=20270102-pss-big-screen-replay") && player.includes("player.css?v=20270102-pss-big-screen-replay"), "big-screen pages must cache-bust the updated global and player stylesheets");
assert.equal(count(player, /data-category="(?:football|multi)"/g), 10, "all ten official broadcaster cards must have a discovery category");
assert.ok(player.includes("data-channel-filter=\"football\"") && player.includes("data-channel-filter=\"multi\"") && playerJs.includes("applyChannelFilters"), "big-screen destination filters must combine with local search");
assert.ok(playerCss.includes(".arena-shortcuts-grid>a:focus-visible") && playerCss.includes("@media(max-width:560px)"), "big-screen destination cards must support TV focus and mobile layouts");
assert.ok(styles.includes(".matchday-console") && styles.includes(".match-view-switch button:focus-visible"), "matchday control room must have responsive accessible styling");
assert.ok(playerCss.includes(".channel-filter-toolbar button:focus-visible"), "remote channel filters must have visible keyboard focus");
assert.ok(playerCss.includes(".channel-card-art") && playerCss.includes("@media(max-width:620px)"), "image-led broadcaster cards must be responsive");
assert.ok(uniqueIds(player), "cinema IDs must be unique");

assert.ok(appJs.includes("teamIconUrl"), "match cards must consume source-provided club crests");
assert.ok(appJs.includes("team-crest"), "match cards must render crest markup");
assert.ok(appJs.includes("match-watch-link"), "match cards must link to official watch destinations");
assert.ok(appJs.includes("https?:") && appJs.includes("logoUrl"), "team crest URLs must be validated");
assert.ok(!appJs.includes("innerHTML"), "match cards must be created with safe DOM APIs");

assert.ok(playerJs.includes("Android TV / keyboard remote navigation"), "cinema must support directional remote navigation");
assert.ok(playerJs.includes("ArrowRight") && playerJs.includes("ArrowDown"), "cinema must support directional key movement");
assert.ok(playerCss.includes(".channel-choice:focus-visible"), "TV remote focus must be visible");
assert.ok(styles.includes(".team-crest img"), "club crests must have controlled image presentation");
assert.ok(styles.includes("@media(max-width:760px){.match-list"), "match cards must adapt to mobile screens");

assert.ok(credits.includes("CC BY-SA 4.0"), "photography licence credits must remain visible");
assert.ok(credits.includes("JaumeBG") && credits.includes("All Blacks vs Argentina"), "rugby photograph author and source must be credited");

assert.equal(count(home, /class="fan-access-dock"/g), 1, "homepage must have one persistent four-action quick-access dock");
assert.ok(home.includes('aria-current="page"') && home.includes('>Home</b>') && home.includes('>Watch</b>') && home.includes('>Matches</b>') && home.includes('>Big screen</b>'), "homepage dock must expose four simple named destinations");
assert.equal(count(player, /class="fan-access-dock"/g), 1, "big-screen page must have one persistent four-action quick-access dock");
assert.ok(player.includes('aria-current="page"') && player.includes('>Big screen</b>'), "big-screen dock must identify the current destination");
assert.ok(styles.includes(".fan-access-dock{") && styles.includes("position:fixed") && styles.includes("env(safe-area-inset-bottom)"), "quick-access dock must remain reachable on small phones and respect safe areas");
assert.ok(styles.includes(".fan-access-dock a:focus-visible") && styles.includes("@media(max-width:360px)"), "quick-access dock must be remote/keyboard focusable and fit narrow phones");
assert.ok(home.includes('href="./live.html?play=sportytv#watch-title"') && home.includes("PLAY SPORTYTV LIVE"), "homepage hero must expose a one-tap official PLAY action");
assert.ok(home.includes('aria-label="Watch sports: play SportyTV official live channel"') && home.includes("<b>Play SportyTV</b>"), "first quick-start card must make the one-tap play action child-simple");
assert.ok(liveJs.includes('get("play")') && liveJs.includes('launchAction === "sportytv"') && liveJs.includes("loadSportyTV();"), "explicit homepage play intent must load the official SportyTV embed only when requested");
assert.equal(count(liveHtml, /class="fan-access-dock"/g), 1, "live channel page must include the persistent quick-access dock");
assert.ok(liveHtml.includes('href="./live.html" aria-current="page"') && liveHtml.includes(">Watch</b>"), "live page dock must identify Watch as the current destination");
assert.ok(liveHtml.includes("styles.css?v=20270102-psl-phase3-one-tap"), "live page must request the current quick-access stylesheet");
assert.ok(liveHtml.includes('id="watch-title"') && liveHtml.includes('id="sportytv-frame"'), "one-tap route must target the real live player and official iframe");
assert.ok(player.includes('aria-label="PLAY SPORTYTV LIVE · OFFICIAL CHANNEL"') && player.includes("<small>Free · selected live events · tap to play</small>") && player.includes(">PLAY ▶</span>"), "big-screen SportyTV card must show an unmistakable PLAY action");
assert.ok(playerCss.includes('.channel-choice[data-channel="sportytv"] .channel-card-arrow') && playerCss.includes("background:#fff;color:#241333"), "SportyTV PLAY action must remain visually distinct on the big-screen card");
assert.ok(home.indexOf('<section class="fixture-spotlight"') < home.indexOf('<section class="fan-quickstart"'), "featured match card must appear immediately after the hero, above quick-start cards");
assert.ok(home.includes('<meta name="theme-color" content="#ffffff">'), "homepage browser chrome must use the premium light theme");
assert.ok(styles.includes("body.sports-home{color-scheme:light;background:#f5f5f7;color:#17171d}"), "homepage must use the light premium palette");
assert.ok(styles.includes(".fixture-spotlight{min-height:410px") && styles.includes(".fixture-team-crest{background:#fff"), "featured match card must use the clean light match presentation");
assert.ok(styles.includes(".sports-home .topbar{position:sticky") && styles.includes("background:rgba(255,255,255,.94)"), "homepage header must use premium sticky light navigation");
assert.ok(home.includes('id="match-recaps"') && home.includes('id="recap-grid"') && home.includes("AFTER THE FINAL WHISTLE"), "homepage must include the automatic completed-match recap shelf");
assert.ok(home.includes("from official clubs, leagues and broadcasters") && home.includes("Check the publisher before watching"), "recap shelf must explain official source discovery and rights limits");
assert.ok(appJs.includes("function renderMatchRecaps") && appJs.includes("function buildOfficialRecapSearch") && appJs.includes('status === "Finished"'), "completed match cards must automatically populate recap discovery from finished results");
assert.ok(appJs.includes("youtube.com/results?search_query=") && appJs.includes("official highlights full match replay"), "recap action must search for match-specific official highlights and replay results");
assert.ok(appJs.includes("now - 30 * 24 * 60 * 60 * 1000") && appJs.includes(".slice(0, 8)"), "match centre must retain a 30-day recap window and show the eight newest completed matches");
assert.ok(appJs.includes('className = "match-recap-link"') && appJs.includes("Find official highlights"), "full-time match cards must also expose official recap discovery");
assert.ok(styles.includes(".recap-library{") && styles.includes(".recap-card{") && styles.includes("@media(max-width:560px){.recap-library"), "recap cards must use the premium responsive light design");
assert.ok(liveHtml.includes("live.css?v=20270102-psl-phase5-hidden-state"), "live page must request the hidden-state fix without stale CSS");
assert.ok(liveCss.includes("#video-placeholder[hidden]{display:none!important}"), "live player placeholder must respect the native hidden state after video launch");
assert.ok(home.includes('id="creator-live"') && home.includes('id="tiktok-creator-handle"') && home.includes('id="open-tiktok-creator-live"'), "homepage must provide a clear TikTok creator LIVE hand-off");
assert.ok(home.includes('id="tiktok-highlight-url"') && home.includes('id="tiktok-highlight-autoplay"') && home.includes('id="tiktok-highlight-player"'), "homepage must include an official TikTok post player and optional muted autoplay controls");
assert.ok(home.includes("TikTok's official Embed Player supports public video posts and playlists") && home.includes("LIVE viewing therefore opens TikTok"), "homepage must distinguish embeddable posts from non-embedded TikTok LIVE streams");
assert.ok(appJs.includes("const videoIdFromUrl") && appJs.includes("https://www.tiktok.com/player/v1/") && appJs.includes("prynce-sport-tiktok-highlight-autoplay"), "TikTok highlight player must validate official post URLs and save optional autoplay preference");
assert.ok(appJs.includes("https://www.tiktok.com/@") && appJs.includes("/live"), "creator LIVE action must open the selected creator's official TikTok LIVE destination");
assert.ok(styles.includes(".creator-live-hub{") && styles.includes(".creator-live-card,.creator-highlight-card{") && styles.includes(".creator-highlight-card{") && styles.includes("@media(max-width:560px){.creator-live-hub"), "creator LIVE and highlight cards must use premium responsive real markup");
assert.equal((home.match(/class="sport-launch-card"/g)||[]).length,5,"homepage must show five real-photo sport cards including boxing");
assert.equal((home.match(/class="fan-quick-card /g)||[]).length,4,"homepage must show four one-tap fan actions including Watch Again");
assert.ok(home.includes("MenFight.jpg") && home.includes("BOXING & COMBAT"),"boxing discovery card must use the credited real boxing photograph");
assert.ok(!player.includes("thumb.wikimedia.org") && player.includes("upload.wikimedia.org"),"big-screen artwork must use the working Wikimedia upload host");
assert.equal((player.match(/<a href="https:\/\//g)||[]).length>0,true,"big-screen destination rail must contain real outbound destinations");
assert.ok(player.includes("eurovisionsport.com/en") && player.includes("1highlight.com") && player.includes("Boxing & combat"),"big-screen rail must include free replay, live sports and boxing destinations");
assert.ok(player.includes("./index.html#match-recaps") && appJs.includes("1highlight.com") && appJs.includes("Browse free official videos"),"player and automatic recap cards must expose free watch-again destinations");

const inlineHomepageScripts = [...home.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(inlineHomepageScripts.length, 1, "homepage must have one controlled inline feed script");
assert.doesNotThrow(() => new Script(inlineHomepageScripts[0][1]), "homepage feed script must parse as valid JavaScript");
assert.ok(home.includes('id="home-watch-poster"') && /id="home-watch-poster"[^>]*hidden/.test(home), "homepage must keep its branded poster available as a fallback, not cover the live player");
assert.ok(/<iframe id="home-sportytv-frame"[^>]*src="https:\/\/www\.youtube-nocookie\.com\/embed\/live_stream\?channel=UCwu87p766uwEyzG1p8dEMlg&amp;autoplay=1&amp;mute=1&amp;playsinline=1&amp;controls=1&amp;rel=0"[^>]*loading="eager"/.test(home), "homepage must eagerly request the official muted autoplay SportyTV live channel");
assert.ok(home.includes("SPORTYTV LIVE · AUTO-PLAY REQUESTED"), "homepage must clearly identify the automatic official live-feed request");
assert.ok(home.includes("loadButton?.addEventListener") && home.includes("frame.hidden=false") && home.includes("poster.hidden=true"), "official preview must load only after an explicit fan action");
assert.ok(/video playback is not confirmed/i.test(home) && home.includes("PREVIEW UNAVAILABLE"), "homepage must not confuse an iframe page load with confirmed video playback");
assert.ok(home.includes('id="home-premium-title"') && home.includes("DStv &amp; SuperSport"), "homepage must expose DStv and SuperSport subscriber sports without navigating to an internal page");
assert.ok(home.includes('href="https://www.dstv.com/en-gh/watch/stream-with-dstv/"') && home.includes('href="https://play.google.com/store/apps/details?id=com.supersport.android.phone"'), "homepage must link to the official DStv Stream and SuperSport app");
assert.ok(home.includes("SUPERSPORT KICKOFF · CH 227") && home.includes("SUPERSPORT AFRICA · CH 228") && home.includes("SUPERSPORT BLITZ · CH 220") && home.includes("SUPERSPORT LALIGA · CH 224") && home.includes("SPORTYTV AFRICA · CH 237"), "homepage must identify the current official Ghana SuperSport and SportyTV DStv channel destinations");
assert.ok(home.includes('href="https://www.dstv.com/en-gh/news/151987/new-dstv-packages-ghana-complete-guide/"') && home.includes("from GHS250/month") && home.includes("every Premier League and Champions League match"), "homepage must link to the current official Ghana DStv Sports package guide and accurately describe its coverage");
assert.ok(home.includes("require the relevant active subscription") && home.includes("do not unlock paid channels"), "premium channel access must disclose account and rights restrictions");
assert.ok(styles.includes(".home-watch-poster") && styles.includes(".home-watch-poster-copy>button:focus-visible") && styles.includes("@media(max-width:640px){.home-watch-poster-copy"), "live preview poster must be responsive and keyboard accessible");
assert.ok(home.includes('const maxChannel="UCj46FV4TFrJncXCshjBbg3w"'), "homepage must use the verified MAX TV GHANA YouTube channel ID");
assert.ok(home.includes('const tv3Channel="UC9VSDs4ZXo3sjOoPkmW2iRQ"') && home.includes('tv3:{src:"https://3news.com/live/tv3",officialPage:true'), "homepage must load the official TV3 Ghana live page in the shared player");
assert.ok(home.includes('data-home-mode="tv3"') && home.includes("TV3 GHANA LIVE · PLAYING"), "TV3 Ghana must be selectable on the homepage and only show playing after YouTube confirms playback");
assert.ok(home.includes('href="https://3news.com/live/tv3"'), "homepage must retain the official TV3 live page as fallback");
assert.ok(home.includes('tv3:{src:"https://3news.com/live/tv3",officialPage:true'), "TV3 official live page must load inside the shared homepage player");
assert.ok(home.includes('details?id=com.sporty.android"') && home.includes("INSTALL SPORTYTV APP"), "homepage must link to the official SportyTV Android app rather than a third-party APK");
assert.ok(home.includes('const maxSportsPlaylist="PLyLZF1xlLyAGrWYMAJbDjUnGO26TGDOjN"'), "homepage must use the official MAX TV GHANA Max Sports playlist");
assert.ok(home.includes('const maxSportsVideo="tAVzcXVQ-tA"') && home.includes('maxsports:{src:youtube(maxSportsVideo)'), "Max Sports mode must start with a verified official football match highlight, not the mixed channel playlist");
assert.ok(home.includes('function fallbackToMaxSports(reason)') && home.includes('currentMode==="maxtv")fallbackToMaxSports(message+') && home.includes('currentMode==="maxtv")fallbackToMaxSports("The embedded Max TV player could not initialise.'), "Max TV player errors must fall back to official Max Sports content in the same player");
assert.ok(home.includes('MAX SPORTS HIGHLIGHTS · PLAYING'), "Max Sports must only show playing after the official player reports playback");
assert.ok(!home.includes('data-home-mode="maxsports"') && !home.includes('data-home-mode="highlights"'), "homepage channel selector must stay focused on live TV, not highlight or replay modes");
assert.ok(home.includes('maxtv:{src:"https://max.com.gh/tv/",officialPage:true'), "MAX TV official live page must load inside the shared homepage player");
assert.ok(home.includes('href="https://max.com.gh/tv/"') && home.includes('href="https://3news.com/live/tv3"'), "MAX TV and TV3 official live pages must remain available as fallback links");
assert.ok(home.includes('MAX TV GHANA · OFFICIAL LIVE PLAYER') && home.includes('MAX TV live broadcast when available'), "Max TV must load its official live page and use an honest fallback poster without claiming unverified playback");
assert.ok(home.includes('currentMode==="maxtv"?"MAX TV GHANA · TAP PLAY"'), "Max TV autoplay-blocked state must instruct viewers to tap play in the same player");
assert.ok(appJs.includes("const MATCH_CACHE_TTL_MS = 45 * 1000") && appJs.includes("window.setInterval(() =>") && appJs.includes("document.visibilityState === \"visible\""), "live match scores must refresh automatically every minute only while the page is visible");
assert.ok(appJs.includes('.filter((match) => match.home && match.away && match.status === "Live")') && appJs.includes("home-match-art") && appJs.includes("home-team-art"), "homepage must show only provider-confirmed live matches with club-crest artwork");
assert.ok(home.includes('id="ghana-tv"') && home.includes('id="ghana-tv-title"'), "homepage must include the Ghanaian TV directory");
assert.ok(home.includes("3news.com/live/tv3") && home.includes("youtube.com/@adomtvgh/live") && home.includes("multitvworld.com/joynews"), "Ghana TV directory must list official broadcaster destinations");
assert.ok(home.includes("youtube.com/@JoyPrimeTV/live") && home.includes("youtube.com/@utvghanaonline/live") && home.includes("max.com.gh/tv"), "Ghana TV directory must include verified official public channel destinations");
assert.ok(home.includes("Ghana National Communications Authority") && home.includes("public online stream is verified") && home.includes("Some channels require a decoder or subscription"), "Ghana TV directory must disclose unverified public streams and subscription limits");
assert.ok(styles.includes(".ghana-tv-directory{") && styles.includes(".ghana-tv-grid{") && styles.includes("@media(max-width:650px){.ghana-tv-directory"), "Ghana TV directory must have responsive real card markup");
assert.ok(home.includes('data-home-mode="onua"') && home.includes('data-home-mode="joyprime"') && home.includes('data-home-mode="ghone"'), "verified Ghanaian stations must be selectable in the shared homepage player");
assert.ok(home.includes('const onuaChannel="UCTHR7PQdogwvExbFDuKH3kg"') && home.includes('const joyPrimeChannel="UC9hyY_wWSJnkUKPfrfOP4dQ"') && home.includes('const ghOneChannel="UChdrRtYPXEIDLJgo-b_2YIg"'), "Ghanaian in-player channels must use verified broadcaster YouTube channel IDs");
assert.ok(home.includes("GTV 24") && home.includes("GTV Life") && home.includes("GTV Govern") && home.includes("Garden City TV") && home.includes("Obonu TV") && home.includes("Agoo TV") && home.includes("Original TV") && home.includes("GHOne TV"), "Ghana TV directory must include the national consortium and GBC digital channels");
assert.ok(appJs.includes('className = "home-match-play"') && appJs.includes('prynce:play-live-match'), "live match cards must offer a one-tap action into the homepage player without internal navigation");
assert.ok(home.includes('window.addEventListener("prynce:play-live-match"') && home.includes('loadFeed("live")'), "live match handoff must load the official sports feed in the existing homepage player");
assert.ok(styles.includes(".home-match-play{") && styles.includes(".home-match-play:focus-visible"), "one-tap live match player controls must be styled and keyboard accessible");
assert.ok(styles.includes(".home-match-art{") && styles.includes(".home-team-art{") && styles.includes(".home-match-card:before"), "live match cards must use premium responsive crest artwork and accent styling");
assert.ok(home.includes("Only provider-confirmed live games appear here") && !home.includes("VIEW ALL SCORES &amp; FIXTURES"), "homepage live-match shelf must exclude fixture navigation and upcoming-only cards");
assert.ok(!home.includes("\\n      else") && !home.includes("\\n   else"), "homepage inline player script must not contain escaped line-break tokens");
console.log("PRYNCE SPORT QA PASS — 127 assertions");
