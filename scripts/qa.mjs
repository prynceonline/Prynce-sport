import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Script } from "node:vm";
const read=(path)=>readFile(new URL("../"+path,import.meta.url),"utf8");
const [home,styles,app,player,playerCss,playerJs,credits,sw,manifest]=await Promise.all([
 read("frontend/index.html"),read("frontend/styles.css"),read("frontend/app.js"),
 read("frontend/player.html"),read("frontend/player.css"),read("frontend/player.js"),
 read("frontend/artwork-credits.html"),read("frontend/service-worker.js"),read("frontend/manifest.json")
]);
const ids=[...home.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(ids.length,new Set(ids).size,"homepage IDs must be unique");
assert.ok(home.includes("b4e436_482b57fab66944cfaeefe0b952034fb9~mv2.webp"),"real stadium artwork must be present");
assert.ok(home.includes('id="home-live-matches"')&&home.includes('id="home-match-cards"'),"live match cards must be on the homepage");
assert.ok(home.indexOf('id="home-live-matches"')<home.indexOf('id="home-channel-title"'),"live matches must appear before channel selection");
for(const link of ["https://sporty.com/sporty-tv","https://max.com.gh/tv/","https://3news.com/live/tv3","https://www.gpl.com.gh/watch"])assert.ok(home.includes(link),"official channel destination missing: "+link);
assert.ok(home.includes("com.sporty.android")&&home.includes("com.sporty.android.tv"),"SportyTV phone and Android TV apps must be linked");
assert.ok(!home.includes("youtube-nocookie.com/embed")&&!home.includes("home-sportytv-frame"),"remove the broken error-150 YouTube iframe");
assert.ok(home.includes("error 150")&&home.includes("sporty.com/sporty-tv"),"explain the embed restriction and provide official playback");
assert.ok(home.includes("home-player-official")===false,"remove obsolete embedded-player error UI");
assert.ok(home.includes("class=\"home-tv-tab sporty-card\"")&&home.includes("class=\"home-tv-tab max-card\""),"channel cards must use real card markup");
assert.ok(home.includes("prynce-white-arena-override"),"strong white homepage overrides must be loaded after the stylesheet");
assert.ok(styles.includes("stadium-led white arena")&&styles.includes("background:#fff!important"),"premium white arena styles must exist");
assert.ok(app.includes('const featured = live.slice(0, 6)')&&app.includes("NO PROVIDER-CONFIRMED LIVE MATCHES"),"only provider-confirmed live matches may be labelled live");
assert.ok(app.includes("home-team-art"),"team artwork from the match provider must render");
assert.ok(player.includes('class="channel-choice')&&playerJs.includes("Android TV / keyboard remote navigation")&&playerCss.includes(".channel-card-art"),"preserve Android TV player, channel artwork and remote controls");
assert.ok(credits.includes("CC BY-SA 4.0"),"preserve artwork credits");
assert.ok(sw.includes("prynce-sport-shell-v11"),"service worker must invalidate old cached shell");
assert.equal(JSON.parse(manifest).start_url,"./index.html","installed app must open directly on homepage");
const scripts=[...home.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1,"homepage must have one small inline controller");
assert.doesNotThrow(()=>new Script(scripts[0][1]),"homepage controller must parse");
console.log("PRYNCE SPORT white live arena QA passed.");
