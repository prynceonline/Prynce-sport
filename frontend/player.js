"use strict";

const officialFrame = document.getElementById("sportytv-live-player");
const officialStatus = document.getElementById("official-player-status");
if (officialFrame && officialStatus) {
  officialFrame.addEventListener("load", () => {
    officialStatus.textContent = "Official Al Nassr vs Al Hilal video loaded · waiting for the broadcaster to start or permit playback. Use the official schedule if unavailable.";
  });
  officialFrame.addEventListener("error", () => {
    officialStatus.textContent = "The official match player could not load here. Open SportyTV's official match video or live schedule.";
  });
}

document.getElementById("year").textContent = String(new Date().getFullYear());

const video = document.getElementById("sports-video");
const container = document.querySelector("[data-shaka-player-container]");
const form = document.getElementById("stream-form");
const urlInput = document.getElementById("stream-url");
const status = document.getElementById("player-status");
const placeholder = document.getElementById("video-placeholder");
const stopButton = document.getElementById("stop-stream");
let player;

function setStatus(message) {
  status.textContent = message;
}

function isHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch (_) {
    return false;
  }
}

async function startPlayer() {
  if (!window.shaka || !shaka.Player.isBrowserSupported()) {
    setStatus("This browser does not support Shaka Player. Try an updated Chrome browser.");
    return false;
  }
  shaka.polyfill.installAll();
  player = new shaka.Player();
  await player.attach(video);
  const ui = new shaka.ui.Overlay(player, container, video);
  ui.configure({
    controlPanelElements: ["play_pause", "time_and_duration", "spacer", "mute", "volume", "fullscreen", "overflow_menu"],
    overflowMenuButtons: ["quality", "captions", "playback_rate"],
    seekBarColors: { base: "rgba(255,255,255,.28)", played: "#a879ff", buffered: "#d9c9f5" }
  });
  player.addEventListener("error", (event) => {
    const detail = event.detail || {};
    setStatus("Playback error " + (detail.code || "") + ". Check the URL, browser support, CORS and broadcaster authorisation.");
  });
  return true;
}

async function loadStream(value) {
  const source = value.trim();
  if (!isHttpUrl(source)) {
    setStatus("Enter a valid HTTP or HTTPS stream manifest URL.");
    return;
  }
  if (!player && !(await startPlayer())) return;
  setStatus("Loading authorised stream…");
  placeholder.hidden = true;
  try {
    await player.load(source);
    setStatus("Stream loaded. Press play to start. Data usage depends on the broadcaster's bitrate.");
  } catch (error) {
    placeholder.hidden = false;
    setStatus("Could not play this stream: " + (error.message || "unsupported format or access denied") + ". PRYNCE SPORT will not bypass DRM, subscriptions or regional restrictions.");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadStream(urlInput.value);
});

stopButton.addEventListener("click", async () => {
  if (player) await player.unload();
  placeholder.hidden = false;
  setStatus("Playback stopped.");
});

window.addEventListener("beforeunload", () => {
  if (player) player.destroy();
});

const source = new URLSearchParams(window.location.search).get("src");
if (source && isHttpUrl(source)) {
  urlInput.value = source;
  loadStream(source);
}
