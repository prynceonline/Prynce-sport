"use strict";
const cinemaPlayer=document.getElementById("cinema-player");
const fullscreenButton=document.getElementById("fullscreen-player");
const officialPreviewButton=document.getElementById("load-official-embed");
const video=document.getElementById("sports-video");
const container=document.querySelector("[data-shaka-player-container]");
const form=document.getElementById("stream-form");
const urlInput=document.getElementById("stream-url");
const status=document.getElementById("player-status");
const placeholder=document.getElementById("video-placeholder");
const stopButton=document.getElementById("stop-stream");
let player;
function setStatus(message){if(status)status.textContent=message;}
async function enterCinemaMode(){try{if(!document.fullscreenElement&&cinemaPlayer?.requestFullscreen){await cinemaPlayer.requestFullscreen();if(screen.orientation?.lock){try{await screen.orientation.lock("landscape");}catch(_){}}}else if(document.fullscreenElement&&document.exitFullscreen){await document.exitFullscreen();}}catch(_){setStatus("Full screen is unavailable in this browser. Use the video's own full-screen control.");}}
fullscreenButton?.addEventListener("click",enterCinemaMode);
document.addEventListener("fullscreenchange",()=>{if(fullscreenButton)fullscreenButton.textContent=document.fullscreenElement?"⛶ Exit full screen":"⛶ Full screen";});
function isHttpUrl(value){try{const parsed=new URL(value);return parsed.protocol==="https:"||parsed.protocol==="http:";}catch(_){return false;}}
async function startPlayer(){if(!window.shaka||!shaka.Player.isBrowserSupported()){setStatus("This browser does not support this player. Try an updated Chrome browser.");return false;}shaka.polyfill.installAll();player=new shaka.Player();await player.attach(video);const ui=new shaka.ui.Overlay(player,container,video);ui.configure({controlPanelElements:["play_pause","time_and_duration","spacer","mute","volume","fullscreen","overflow_menu"],overflowMenuButtons:["quality","captions","playback_rate"],seekBarColors:{base:"rgba(255,255,255,.28)",played:"#a879ff",buffered:"#d9c9f5"}});player.addEventListener("error",(event)=>{const detail=event.detail||{};setStatus("Playback error "+(detail.code||"")+". Check broadcaster URL, browser support, CORS and authorisation.");});return true;}
function stopHls(){if(window.activeHlsPlayer){window.activeHlsPlayer.destroy();window.activeHlsPlayer=null;}}
function tryAutoplay(){const playPromise=video.play();if(playPromise&&typeof playPromise.catch==="function")playPromise.catch(()=>setStatus("STREAM READY · tap play in the video controls; browser autoplay policy blocked automatic playback."));}
function loadWithHls(source){
  if(!window.Hls||!Hls.isSupported())return false;
  stopHls();
  const hls=new Hls({enableWorker:true,lowLatencyMode:true,capLevelToPlayerSize:true,startLevel:-1,maxBufferLength:30,backBufferLength:30});
  window.activeHlsPlayer=hls;
  hls.attachMedia(video);
  hls.on(Hls.Events.MEDIA_ATTACHED,()=>hls.loadSource(source));
  hls.on(Hls.Events.MANIFEST_PARSED,()=>{setStatus("HLS MATCH READY · adaptive quality enabled; starting playback.");tryAutoplay();});
  hls.on(Hls.Events.ERROR,(_event,data)=>{if(data.fatal){setStatus("HLS PLAYBACK ERROR · "+data.type+" · "+data.details+". Check stream availability, CORS and broadcaster permission.");stopHls();placeholder.hidden=false;}});
  return true;
}
async function loadStream(value){
  const source=value.trim();
  video.muted=true;
  video.playsInline=true;
  video.autoplay=true;
  if(!isHttpUrl(source)){setStatus("Enter a valid HTTP or HTTPS stream URL.");return;}
  if(officialFrame)officialFrame.hidden=true;
  if(video)video.hidden=false;
  if(placeholder)placeholder.hidden=false;
  stopHls();
  if(player){await player.unload().catch(()=>{});}
  setStatus("Connecting to the authorised broadcaster feed…");
  const isHls=/\.m3u8(?:$|[?#])/i.test(source);
  if(isHls&&loadWithHls(source)){return;}
  if(isHls&&video.canPlayType("application/vnd.apple.mpegurl")){
    video.src=source;video.load();
    video.addEventListener("canplay",()=>{placeholder.hidden=true;setStatus("NATIVE HLS READY · starting playback.");tryAutoplay();},{once:true});
    video.addEventListener("error",()=>setStatus("NATIVE HLS ERROR · check broadcaster availability and permissions."),{once:true});
    return;
  }
  if(!player&&!(await startPlayer())){setStatus("No compatible playback engine is available for this stream on this browser.");return;}
  try{
    await player.load(source);
    placeholder.hidden=true;
    setStatus("STREAM LOADED · starting playback. Live status is confirmed only after video begins.");
    tryAutoplay();
  }catch(error){
    placeholder.hidden=false;
    setStatus("Could not play this stream: "+(error.message||"unsupported format or access denied")+". PRYNCE SPORT will not bypass DRM, subscriptions or regional restrictions.");
  }
}
form?.addEventListener("submit",(event)=>{event.preventDefault();loadStream(urlInput.value);});
stopButton?.addEventListener("click",async()=>{stopHls();if(player)await player.unload();if(video){video.pause();video.removeAttribute("src");video.load();}placeholder.hidden=false;setStatus("PLAYBACK STOPPED · choose another authorised match feed.");});
video?.addEventListener("playing",()=>{if(placeholder)placeholder.hidden=true;setStatus("PLAYING · video playback confirmed.");});
video?.addEventListener("waiting",()=>setStatus("BUFFERING · waiting for broadcaster video data."));
video?.addEventListener("pause",()=>{if(!video.ended&&video.currentTime>0)setStatus("PAUSED · press play to continue.");});
video?.addEventListener("ended",()=>setStatus("PLAYBACK ENDED · return to the match guide for another fixture."));
window.addEventListener("beforeunload",()=>{stopHls();if(player)player.destroy();});

const officialFrame=document.getElementById("official-live-frame");
const channelSubtitle=document.getElementById("channel-subtitle");
const SPORTY_CHANNEL_ID="UCwu87p766uwEyzG1p8dEMlg";
const SPORTY_LIVE_EMBED="https://www.youtube-nocookie.com/embed/live_stream?channel="+SPORTY_CHANNEL_ID+"&autoplay=1&mute=1&playsinline=1&rel=0";
function showOfficialSportyTV(loadPreview=false){
  stopHls();if(player){player.unload().catch(()=>{});}
  if(video){video.pause();video.hidden=true;}
  if(officialFrame){
    if(loadPreview){officialFrame.hidden=false;officialFrame.src=SPORTY_LIVE_EMBED;placeholder.hidden=true;setStatus("REQUESTING OFFICIAL SPORTYTV PREVIEW · waiting for broadcaster video. Playback is not confirmed.");}
    else{officialFrame.hidden=true;officialFrame.removeAttribute("src");placeholder.hidden=false;setStatus("READY · choose Load SportyTV preview or open the official live channel. No live video is claimed.");}
  }
  if(channelSubtitle)channelSubtitle.textContent="SPORTYTV · OFFICIAL CHANNEL · EMBED MAY BE RESTRICTED";
  document.querySelectorAll(".channel-choice").forEach((node)=>{
    const active=node.dataset.channel==="sportytv";
    node.classList.toggle("is-active",active);
    if(node.tagName==="BUTTON")node.setAttribute("aria-pressed",String(active));
  });
}
officialFrame?.addEventListener("load",()=>setStatus("YOUTUBE EMBED PAGE LOADED · video playback is not confirmed. If unavailable or error 150 appears, use the official live channel link or app."));
officialFrame?.addEventListener("error",()=>setStatus("OFFICIAL EMBED UNAVAILABLE · open SportyTV’s verified live streams directly or choose another authorised broadcaster."));
document.querySelectorAll('[data-channel="sportytv"]').forEach((button)=>button.addEventListener("click",()=>showOfficialSportyTV(true)));
officialPreviewButton?.addEventListener("click",()=>showOfficialSportyTV(true));

const channelSearch=document.getElementById("channel-search");
const channelFilterStatus=document.getElementById("channel-filter-status");
const channelChoices=[...document.querySelectorAll(".channel-choice")];
const channelEmpty=document.createElement("p");channelEmpty.className="channel-filter-empty";channelEmpty.textContent="No broadcaster matches that search. Try another channel name.";channelEmpty.setAttribute("role","status");
document.querySelector(".channel-switcher-grid")?.after(channelEmpty);
let activeChannelCategory="all";
const channelFilterButtons=[...document.querySelectorAll("[data-channel-filter]")];
function applyChannelFilters(){
  const query=channelSearch?.value.trim().toLocaleLowerCase()||"";
  let visible=0;
  channelChoices.forEach((choice)=>{
    const categoryMatch=activeChannelCategory==="all"||choice.dataset.category===activeChannelCategory;
    const searchMatch=choice.textContent.toLocaleLowerCase().includes(query);
    choice.hidden=!(categoryMatch&&searchMatch);
    if(!choice.hidden)visible++;
  });
  channelEmpty.classList.toggle("is-visible",visible===0);
  if(channelFilterStatus)channelFilterStatus.textContent=visible+" of "+channelChoices.length+" official destinations shown. "+(activeChannelCategory==="all"?"All sports":activeChannelCategory==="football"?"Football destinations":"Multi-sport destinations")+(query?" · search applied.":".");
}
channelSearch?.addEventListener("input",applyChannelFilters);
channelFilterButtons.forEach((button)=>button.addEventListener("click",()=>{
  activeChannelCategory=button.dataset.channelFilter||"all";
  channelFilterButtons.forEach((item)=>item.setAttribute("aria-pressed",String(item===button)));
  applyChannelFilters();
}));
/* Android TV / keyboard remote navigation for the broadcaster card grid. */
const channelGrid=document.querySelector(".channel-switcher-grid");
channelGrid?.addEventListener("keydown",(event)=>{
  const keys=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"];
  if(!keys.includes(event.key))return;
  const visibleChoices=[...channelGrid.querySelectorAll(".channel-choice:not([hidden])")];
  const currentIndex=visibleChoices.indexOf(document.activeElement);
  if(currentIndex<0)return;
  const columns=Math.max(1,getComputedStyle(channelGrid).gridTemplateColumns.split(" ").length);
  let nextIndex=currentIndex;
  if(event.key==="ArrowRight")nextIndex=Math.min(visibleChoices.length-1,currentIndex+1);
  if(event.key==="ArrowLeft")nextIndex=Math.max(0,currentIndex-1);
  if(event.key==="ArrowDown")nextIndex=Math.min(visibleChoices.length-1,currentIndex+columns);
  if(event.key==="ArrowUp")nextIndex=Math.max(0,currentIndex-columns);
  if(event.key==="Home")nextIndex=0;
  if(event.key==="End")nextIndex=visibleChoices.length-1;
  if(nextIndex!==currentIndex){event.preventDefault();visibleChoices[nextIndex].focus();}
});

const source=new URLSearchParams(window.location.search).get("src");if(source&&isHttpUrl(source)){if(officialFrame)officialFrame.hidden=true;if(video)video.hidden=false;urlInput.value=source;loadStream(source);}else{showOfficialSportyTV(false);}
const year=document.getElementById("year");if(year)year.textContent=String(new Date().getFullYear());
