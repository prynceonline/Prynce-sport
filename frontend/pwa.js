"use strict";

let installPrompt = null;
const installButton = document.getElementById("install-app");
const installStatus = document.getElementById("install-status");

function showInstallButton(show) {
  if (installButton) installButton.hidden = !show;
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  showInstallButton(true);
  if (installStatus) installStatus.textContent = "Install PRYNCE SPORT on this device.";
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  showInstallButton(false);
  if (installStatus) installStatus.textContent = "PRYNCE SPORT installed.";
});

if (installButton) {
  installButton.addEventListener("click", async () => {
    if (!installPrompt) {
      if (installStatus) installStatus.textContent = "In Chrome, open the browser menu and choose Install app or Add to Home screen.";
      return;
    }
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    showInstallButton(false);
  });
}

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
      .then(() => {
        if (installStatus && !installPrompt) installStatus.textContent = "App-ready: offline website shell enabled.";
      })
      .catch(() => {
        if (installStatus) installStatus.textContent = "App install needs HTTPS and an available service worker.";
      });
  });
}
