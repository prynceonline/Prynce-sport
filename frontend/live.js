"use strict";

const loadButton = document.getElementById("load-sportytv");
const frame = document.getElementById("sportytv-frame");
const placeholder = document.getElementById("video-placeholder");
const state = document.getElementById("stream-state");
const SPORTYTV_CHANNEL_ID = "UCwu87p766uwEyzG1p8dEMlg";

function loadSportyTV() {
  if (!frame || !placeholder || !state) return;
  if (!frame.src) {
    const query = new URLSearchParams({
      channel: SPORTYTV_CHANNEL_ID,
      autoplay: "1",
      mute: "1",
      playsinline: "1"
    });
    frame.src = "https://www.youtube.com/embed/live_stream?" + query.toString();
  }
  frame.hidden = false;
  placeholder.hidden = true;
  state.textContent = "CONNECTING · OFFICIAL YOUTUBE LIVE";
}

function showLoadError() {
  if (state) state.textContent = "IF NO EVENT IS LIVE, OPEN THE OFFICIAL CHANNEL";
}

if (loadButton) loadButton.addEventListener("click", loadSportyTV);
document.querySelectorAll("[data-load-sportytv]").forEach((button) => {
  button.addEventListener("click", () => {
    loadSportyTV();
    document.getElementById("watch-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});
if (frame) {
  frame.addEventListener("error", showLoadError);
  frame.addEventListener("load", () => {
    if (state) state.textContent = "OFFICIAL PLAYER OPEN · LIVE EVENT DEPENDS ON BROADCAST SCHEDULE";
  });
}
// A homepage PLAY tap carries explicit intent to load this official channel.
const launchAction = new URLSearchParams(window.location.search).get("play");
if (launchAction === "sportytv") {
  loadSportyTV();
  document.getElementById("watch-title")?.scrollIntoView({ behavior: "auto", block: "start" });
}

const year = document.getElementById("year");
if (year) year.textContent = String(new Date().getFullYear());
