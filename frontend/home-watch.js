"use strict";
(() => {
  const video=document.getElementById("home-sport-video");
  const placeholder=document.getElementById("home-watch-unavailable");
  const state=document.getElementById("home-watch-state");
  const message=document.getElementById("home-watch-message");
  const footnote=document.getElementById("home-watch-footnote");
  if(!video||!placeholder)return;
  const source=String(window.PRYNCE_CONFIG?.sportyTvStreamUrl||"").trim();
  const validHttp=value=>{try{const u=new URL(value);return u.protocol==="https:"||u.protocol==="http:";}catch(_){return false;}};
  if(!source||!validHttp(source)){
    state.textContent="SportyTV live feed not yet authorised for embedding";
    message.textContent="The previous YouTube embed returned error 150. This homepage player will not repeat that broken embed. SportyTV must provide PRYNCE SPORT with an authorised HLS/DASH feed or embeddable player before live video can play here.";
    footnote.textContent="PLAYER READY · waiting for SportyTV partner feed credentials/URL. No live match is claimed until the video fires its playing event.";
    return;
  }
  video.hidden=false;placeholder.hidden=true;video.src=source;video.muted=true;video.autoplay=true;video.playsInline=true;
  video.addEventListener("playing",()=>{footnote.textContent="LIVE VIDEO PLAYING · playback confirmed by the browser.";});
  video.addEventListener("waiting",()=>{footnote.textContent="BUFFERING · waiting for SportyTV video data.";});
  video.addEventListener("error",()=>{video.hidden=true;placeholder.hidden=false;state.textContent="SportyTV stream unavailable";message.textContent="The authorised feed could not be played. Check broadcaster URL, CORS policy, region and stream availability.";footnote.textContent="PLAYBACK FAILED · no false live status shown.";});
  const play=video.play();if(play&&typeof play.catch==="function")play.catch(()=>{footnote.textContent="STREAM READY · tap play; this browser blocked automatic playback.";});
})();
