"use strict";

const video = document.getElementById("video");
const input = document.getElementById("stream-url");
const button = document.getElementById("play-button");
const state = document.getElementById("player-state");
const error = document.getElementById("player-error");
let player;

function message(text) { state.textContent = text; }

async function loadStream() {
  error.textContent = "";
  const raw = input.value.trim();
  let url;
  try { url = new URL(raw); } catch { error.textContent = "Enter a valid HTTPS broadcast URL."; return; }
  if (url.protocol !== "https:") {
    error.textContent = "Only HTTPS broadcast URLs are accepted.";
    return;
  }
  if (!window.shaka || !shaka.Player.isBrowserSupported()) {
    error.textContent = "This browser does not support the Shaka playback engine.";
    return;
  }
  try {
    if (player) await player.destroy();
    player = new shaka.Player();
    await player.attach(video);
    player.addEventListener("error", (event) => {
      error.textContent = "Playback error " + event.detail.code + ". Check source availability and broadcaster permissions.";
      message("Unable to play this source.");
    });
    message("Connecting to authorised broadcast…");
    await player.load(url.href);
    message("Broadcast loaded. Press play when ready.");
  } catch (err) {
    error.textContent = "Could not load this broadcast. The URL may be unavailable, unsupported or restricted.";
    message("Playback unavailable.");
  }
}

button.addEventListener("click", loadStream);
window.addEventListener("pagehide", () => { if (player) player.destroy(); });
