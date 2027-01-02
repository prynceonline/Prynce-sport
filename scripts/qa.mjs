import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Script } from "node:vm";
const read=(path)=>readFile(new URL("../"+path,import.meta.url),"utf8");
const [home,styles,app,player,playerCss,playerJs,credits,sw]=await Promise.all([
 read("frontend/index.html"),read("frontend/styles.css"),read("frontend/app.js"),
 read("frontend/player.html"),read("frontend/player.css"),read("frontend/player.js"),
 read("frontend/artwork-credits.html"),read("frontend/service-worker.js")
]);
const ids=[...home.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(ids.length,new Set(ids).size,"homepage IDs must be unique");
assert.ok(home.includes('id="home-sportytv-frame"')&&home.includes("live_stream?channel=UCwu87p766uwEyzG1p8dEMlg"),"homepage must open directly on SportyTV live");
assert.ok(home.includes('id="home-match-cards"')&&home.includes('class="home-live-matches"'),"verified live match cards must be on the home screen");
assert.ok(home.indexOf('class="home-live-matches"')<home.indexOf('class="home-channel-section"'),"live games must appear before channel selection");
for(const mode of ["live","maxtv","tv3","onua","joyprime","ghone","highlights"])assert.ok(home.includes('data-home-mode="'+mode+'"'),"one-tap channel missing: "+mode);
assert.ok(home.includes("https://3news.com/live/tv3")&&home.includes("youtube-nocookie.com/embed/live_stream"),"official broadcaster destinations must be used");
assert.ok(home.includes("home-player-official")&&home.includes("NO PLAYBACK CONFIRMED"),"player must expose official fallback when embedded playback is unavailable");
assert.ok(!home.includes("Built on WIX")&&!home.includes("home-watch-poster")&&!home.includes("home-premium-sports"),"remove Wix badge, stale poster and cluttered legacy shelf");
assert.ok(styles.includes("PSL SUPREME 2027 — white, mobile-first")&&styles.includes("background:#f7f8fc!important"),"homepage must use white premium styling");
assert.ok(app.includes('const featured = live.slice(0, 6)')&&app.includes("NO PROVIDER-CONFIRMED LIVE MATCHES"),"match cards must only show provider-confirmed live games");
assert.ok(app.includes("Promise.allSettled")&&app.includes("liveLeagueSet = availableLeagues.slice(0, 36)"),"multi-competition feeds must be resilient");
assert.ok(player.includes('class="channel-choice')&&playerJs.includes("Android TV / keyboard remote navigation")&&playerCss.includes(".channel-card-art"),"preserve Android TV player, channel artwork and remote controls");
assert.ok(credits.includes("CC BY-SA 4.0"),"preserve artwork credits");
assert.ok(sw.includes("prynce-sport-shell-v10"),"service worker must invalidate old dark cached shell");
const scripts=[...home.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1,"homepage must have one inline player controller");
assert.doesNotThrow(()=>new Script(scripts[0][1]),"homepage player controller must parse");
console.log("PRYNCE SPORT white one-screen live experience QA passed.");
