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
const sportyPlayFallback=document.getElementById("sporty-play-fallback");
const sportyPlayMessage=document.getElementById("sporty-play-message");
const sportyPlayButton=document.getElementById("sporty-play-button");
let sportyYoutubePlayer=null;
let sportyMode="highlights";
let youtubeApiPromise=null;
function ensureYouTubeApi(){
  if(window.YT&&window.YT.Player)return Promise.resolve();
  if(youtubeApiPromise)return youtubeApiPromise;
  youtubeApiPromise=new Promise((resolve,reject)=>{
    const previous=window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady=()=>{if(typeof previous==="function")previous();resolve();};
    const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.onerror=()=>reject(new Error("YouTube player API could not load."));document.head.appendChild(script);
  });
  return youtubeApiPromise;
}
function startOfficialYoutube(url,mode){
  sportyMode=mode;
  if(sportyPlayFallback)sportyPlayFallback.hidden=true;
  if(!officialFrame)return;
  if(sportyYoutubePlayer){try{sportyYoutubePlayer.destroy();}catch(_){}sportyYoutubePlayer=null;}
  officialFrame.hidden=false;
  const separator=url.includes("?")?"&":"?";
  officialFrame.src=url+separator+"enablejsapi=1&origin="+encodeURIComponent(window.location.origin);
  ensureYouTubeApi().then(()=>{
    sportyYoutubePlayer=new YT.Player(officialFrame,{events:{
      onReady:(event)=>{event.target.mute();event.target.playVideo();},
      onStateChange:(event)=>{
        if(event.data===YT.PlayerState.PLAYING){if(placeholder)placeholder.hidden=true;if(sportyPlayFallback)sportyPlayFallback.hidden=true;setStatus(sportyMode==="live"?"PLAYING · SportyTV live channel video confirmed.":"PLAYING · SportyTV official highlights confirmed.");}
        else if(event.data===YT.PlayerState.BUFFERING)setStatus("BUFFERING · waiting for SportyTV video data.");
      },
      onAutoplayBlocked:()=>{if(placeholder)placeholder.hidden=false;if(sportyPlayMessage)sportyPlayMessage.textContent="Android blocked automatic playback";if(sportyPlayFallback)sportyPlayFallback.hidden=false;setStatus("READY · tap PLAY IN THIS SCREEN to start SportyTV.");},
      onError:(event)=>{if(placeholder)placeholder.hidden=false;if(sportyPlayMessage)sportyPlayMessage.textContent="This SportyTV video cannot be embedded here";if(sportyPlayFallback)sportyPlayFallback.hidden=false;setStatus("EMBED UNAVAILABLE · SportyTV/YouTube has restricted this video or region. The official app remains available.");}
    }});
  }).catch(()=>{if(sportyPlayMessage)sportyPlayMessage.textContent="SportyTV player could not load";if(sportyPlayFallback)sportyPlayFallback.hidden=false;setStatus("YouTube player controls could not load. Use the official SportyTV app.");});
}
sportyPlayButton?.addEventListener("click",()=>{if(sportyYoutubePlayer){sportyYoutubePlayer.unMute();sportyYoutubePlayer.playVideo();}else if(sportyMode==="live"){startOfficialYoutube(SPORTY_LIVE_EMBED,"live");}else{startOfficialYoutube("https://www.youtube-nocookie.com/embed/videoseries?list=UUwu87p766uwEyzG1p8dEMlg&autoplay=1&mute=1&playsinline=1&rel=0","highlights");}});
const channelSubtitle=document.getElementById("channel-subtitle");
const SPORTY_CHANNEL_ID="UCwu87p766uwEyzG1p8dEMlg";
const SPORTY_LIVE_EMBED="https://www.youtube-nocookie.com/embed/live_stream?channel="+SPORTY_CHANNEL_ID+"&autoplay=1&mute=1&playsinline=1&rel=0";
function showSportyHighlights(){
  stopHls();if(player){player.unload().catch(()=>{});}
  if(video){video.pause();video.hidden=true;}
  if(officialFrame){
    officialFrame.hidden=false;
    startOfficialYoutube("https://www.youtube-nocookie.com/embed/videoseries?list=UUwu87p766uwEyzG1p8dEMlg&autoplay=1&mute=1&playsinline=1&rel=0","highlights");
  }
  if(placeholder)placeholder.hidden=true;
  if(channelSubtitle)channelSubtitle.textContent="SPORTYTV · OFFICIAL HIGHLIGHTS";
  setStatus("SPORTYTV OFFICIAL HIGHLIGHTS · playlist requested in the homepage player. Playback depends on YouTube embed and regional availability.");
  document.querySelectorAll(".channel-choice").forEach((node)=>node.classList.toggle("is-active",node.dataset.channel==="sporty-highlights"));
}
function showSportyLiveMatch(detail={}){
  stopHls();
  if(player){player.unload().catch(()=>{});}
  if(video){video.pause();video.hidden=true;}
  if(officialFrame){
    officialFrame.hidden=false;
    startOfficialYoutube(SPORTY_LIVE_EMBED,"live");
  }
  if(placeholder){placeholder.hidden=false;const title=placeholder.querySelector("strong");if(title)title.textContent="Waiting for SportyTV’s live broadcast";const note=placeholder.querySelector("span");if(note)note.textContent="The official live video will appear here when SportyTV has a public, embeddable match available in Ghana. The player will not claim LIVE until video starts.";}
  if(channelSubtitle)channelSubtitle.textContent="SPORTYTV · OFFICIAL LIVE MATCH CHANNEL";
  const matchup=[detail.home,detail.away].filter(Boolean).join(" vs ");
  setStatus((matchup?matchup+" · ":"")+"REQUESTING SPORTYTV'S OFFICIAL LIVE CHANNEL IN THIS PLAYER. Video appears only when SportyTV is broadcasting a public, embeddable event in Ghana; otherwise choose official highlights.");
  document.querySelectorAll(".channel-choice").forEach((node)=>node.classList.toggle("is-active",node.dataset.channel==="sportytv"));
  cinemaPlayer?.scrollIntoView({behavior:"smooth",block:"start"});
}
window.addEventListener("prynce:play-live-match",(event)=>showSportyLiveMatch(event.detail||{}));
function showOfficialSportyTV(openOfficial=false){
  stopHls();if(player){player.unload().catch(()=>{});}
  if(video){video.pause();video.hidden=true;}
  if(officialFrame){officialFrame.hidden=true;officialFrame.removeAttribute("src");}
  if(placeholder)placeholder.hidden=false;
  if(channelSubtitle)channelSubtitle.textContent="SPORTYTV · OFFICIAL GHANA LIVE ACCESS";
  setStatus("SPORTYTV LIVE · opening the broadcaster's official live destination. Embedded live playback is not available in this session.");
  document.querySelectorAll(".channel-choice").forEach((node)=>node.classList.toggle("is-active",node.dataset.channel==="sportytv"));
  if(openOfficial)window.open("https://www.youtube.com/@sportytvafrica/live","_blank","noopener,noreferrer");
}
document.querySelectorAll('[data-channel="sportytv"]').forEach((button)=>button.addEventListener("click",()=>showSportyLiveMatch({source:"channel-selection"})));
document.querySelectorAll('[data-channel="sporty-highlights"]').forEach((button)=>button.addEventListener("click",showSportyHighlights));
officialPreviewButton?.addEventListener("click",()=>showSportyLiveMatch({source:"manual-retry"}));

const channelSearch=document.getElementById("channel-search");
const channelFilterStatus=document.getElementById("channel-filter-status");
const channelChoices=[...document.querySelectorAll(".channel-choice")];
const channelEmpty=document.createElement("p");channelEmpty.className="channel-filter-empty";channelEmpty.textContent="No broadcaster matches that search. Try another channel name.";channelEmpty.setAttribute("role","status");
document.querySelector(".channel-switcher-grid")?.after(channelEmpty);
channelSearch?.addEventListener("input",()=>{const query=channelSearch.value.trim().toLocaleLowerCase();let visible=0;channelChoices.forEach((choice)=>{const match=choice.textContent.toLocaleLowerCase().includes(query);choice.hidden=!match;if(match)visible++;});channelEmpty.classList.toggle("is-visible",visible===0);if(channelFilterStatus)channelFilterStatus.textContent=visible+" of "+channelChoices.length+" official destinations shown. "+(query?"Search results are filtered locally.":"SportyTV is the first destination.");});
const source=new URLSearchParams(window.location.search).get("src");if(source&&isHttpUrl(source)){if(officialFrame)officialFrame.hidden=true;if(video)video.hidden=false;urlInput.value=source;loadStream(source);}else{showSportyLiveMatch({source:"homepage"});}
const year=document.getElementById("year");if(year)year.textContent=String(new Date().getFullYear());
