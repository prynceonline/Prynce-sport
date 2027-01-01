
const cinemaPlayer = document.getElementById("cinema-player");
const fullscreenButton = document.getElementById("fullscreen-player");

async function enterCinemaMode() {
  try {
    if (cinemaPlayer && !document.fullscreenElement && cinemaPlayer.requestFullscreen) {
      await cinemaPlayer.requestFullscreen();
      if (screen.orientation && screen.orientation.lock) {
        try { await screen.orientation.lock("landscape"); } catch (_) { /* optional */ }
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch (_) {
    setOfficialStatus("Full screen is not available here. Use the video player's own full-screen control.");
  }
}
if (fullscreenButton) fullscreenButton.addEventListener("click", enterCinemaMode);
document.addEventListener("fullscreenchange", () => {
  if (fullscreenButton) fullscreenButton.textContent = document.fullscreenElement ? "⛶ Exit full screen" : "⛶ Full screen";
});

const officialFrame = document.getElementById("sportytv-live-player");
const officialStatus = document.getElementById("official-player-status");

function setOfficialStatus(message) {
  if (officialStatus) officialStatus.textContent = message;
}

function attachOfficialPlayerMonitor() {
  if (!officialFrame || !window.YT || !window.YT.Player) return;
  new YT.Player(officialFrame, {
    events: {
      onReady: () => setOfficialStatus("LIVE CHANNEL READY · muted autoplay requested. If it does not start, press play. Status changes to PLAYING only after confirmation."),
      onStateChange: (event) => {
        const states = window.YT.PlayerState;
        if (event.data === states.PLAYING) setOfficialStatus("PLAYING · SportyTV official live broadcast. Use the video controls to unmute.");
        else if (event.data === states.BUFFERING) setOfficialStatus("BUFFERING · waiting for SportyTV video data.");
        else if (event.data === states.PAUSED) setOfficialStatus("PAUSED · press play to continue.");
        else if (event.data === states.ENDED) setOfficialStatus("BROADCAST ENDED · open SportyTV's official schedule for the next event.");
        else if (event.data === states.CUED) setOfficialStatus("VIDEO CUED · press play when the broadcaster makes it available.");
      },
      onError: (event) => {
        if (event.data === 150 || event.data === 101) {
          setOfficialStatus("EMBED BLOCKED · YouTube error " + event.data + ". This broadcast cannot play inside this embedded screen in the current test. Open SportyTV's official live channel or Android app.");
        } else {
          setOfficialStatus("LIVE CHANNEL UNAVAILABLE · YouTube player error " + event.data + ". Availability, territory or broadcaster settings may prevent playback. Open SportyTV's official live channel or app.");
        }
      }
    }
  });
}

if (officialFrame) {
  setOfficialStatus("CONNECTING · loading SportyTV's official match video.");
  window.onYouTubeIframeAPIReady = attachOfficialPlayerMonitor;
  if (window.YT && window.YT.Player) {
    attachOfficialPlayerMonitor();
  } else {
    const api = document.createElement("script");
    api.src = "https://www.youtube.com/iframe_api";
    api.async = true;
    api.onerror = () => setOfficialStatus("PLAYER STATUS MONITOR UNAVAILABLE · use the video controls or open the official stream directly.");
    document.head.append(api);
  }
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
