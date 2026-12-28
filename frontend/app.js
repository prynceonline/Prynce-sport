"use strict";

document.getElementById("year").textContent = String(new Date().getFullYear());

const filters = ["sport", "region", "competition"].map((id) => document.getElementById(id));
const statusNode = document.querySelector("#matches .status");
const matchArea = document.querySelector(".empty-state");
const endpoint = window.PRYNCE_CONFIG?.matchesEndpoint?.trim();
const OPENLIGA_SEASON = new Date().getFullYear();
const OPENLIGA_URL = `https://api.openligadb.de/getmatchdata/bl1/${OPENLIGA_SEASON}`;
const CACHE_KEY = "prynce-sport-openligadb-bl1-v1";
const CACHE_TTL_MS = 5 * 60 * 1000;

function setStatus(message) {
  statusNode.lastChild.textContent = " " + message;
}

function showMessage(title, message, statusText) {
  matchArea.replaceChildren();
  const heading = document.createElement("h3");
  heading.textContent = title;
  const paragraph = document.createElement("p");
  paragraph.textContent = message;
  matchArea.append(heading, paragraph);
  setStatus(statusText);
}

function latestScore(match) {
  const results = Array.isArray(match.matchResults) ? match.matchResults : [];
  if (!results.length) return null;
  const result = results.reduce((latest, item) =>
    !latest || Number(item.resultOrderID || 0) > Number(latest.resultOrderID || 0) ? item : latest, null);
  if (result.result == null || result.result == undefined) return null;
  return { home: result.pointsTeam1, away: result.pointsTeam2 };
}

function normaliseOpenLigaMatch(match) {
  const score = latestScore(match);
  const kickoff = match.matchDateTimeUTC || match.matchDateTime || null;
  return {
    home: match.team1?.teamName || "Home team",
    away: match.team2?.teamName || "Away team",
    competition: match.leagueName || "German Bundesliga",
    country: "Germany",
    kickoff_at: kickoff,
    status: match.matchIsFinished ? "Finished" : "Scheduled / result pending",
    home_score: score?.home ?? null,
    away_score: score?.away ?? null
  };
}

async function getOpenLigaMatches() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (cached && Date.now() - cached.savedAt < CACHE_TTL_MS && Array.isArray(cached.matches)) {
      return cached.matches;
    }
  } catch (_) {
    // Ignore unavailable or malformed browser storage and fetch fresh data.
  }

  const response = await fetch(OPENLIGA_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("OpenLigaDB returned HTTP " + response.status);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("OpenLigaDB returned an unexpected response");
  const matches = data.map(normaliseOpenLigaMatch);
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), matches }));
  } catch (_) {
    // Storage is optional; the live page still works without it.
  }
  return matches;
}

function renderMatches(matches, providerName) {
  matchArea.replaceChildren();
  if (!matches.length) {
    showMessage("No Bundesliga fixtures in this date window", "The connected source returned no matches for the selected dates. Try again later.", providerName);
    return;
  }
  const list = document.createElement("div");
  list.className = "match-list";
  matches.forEach((match) => {
    const card = document.createElement("article");
    card.className = "match-card";
    const competition = document.createElement("p");
    competition.className = "match-competition";
    competition.textContent = [match.competition, match.country].filter(Boolean).join(" · ");
    const teams = document.createElement("h3");
    teams.textContent = match.home + "  vs  " + match.away;
    const detail = document.createElement("p");
    detail.className = "match-detail";
    const date = match.kickoff_at ? new Date(match.kickoff_at).toLocaleString() : "Kick-off time unavailable";
    const score = match.home_score == null || match.away_score == null ? "" : " · " + match.home_score + "–" + match.away_score;
    detail.textContent = date + " · " + match.status + score;
    card.append(competition, teams, detail);
    list.append(card);
  });
  matchArea.append(list);
  setStatus(matches.length + " Bundesliga fixtures · " + providerName);
}

function filterMatches(matches) {
  const selectedSport = document.getElementById("sport").value;
  const selectedRegion = document.getElementById("region").value;
  const selectedCompetition = document.getElementById("competition").value;
  const now = Date.now();
  const from = now - 7 * 24 * 60 * 60 * 1000;
  const to = now + 7 * 24 * 60 * 60 * 1000;
  return matches.filter((match) => {
    const date = match.kickoff_at ? new Date(match.kickoff_at).getTime() : NaN;
    const dateOK = Number.isFinite(date) && date >= from && date <= to;
    const regionOK = selectedRegion === "all" || selectedRegion === "Europe";
    const competitionOK = selectedCompetition === "all" ||
      (selectedCompetition === "Bundesliga" && /bundesliga/i.test(match.competition));
    const sportOK = selectedSport === "all" || selectedSport === "Football";
    return dateOK && regionOK && competitionOK && sportOK;
  });
}

async function loadMatches() {
  setStatus("Connecting…");
  try {
    let matches;
    let providerName;
    if (endpoint) {
      const url = new URL(endpoint);
      const today = new Date().toISOString().slice(0, 10);
      url.searchParams.set("dateFrom", today);
      url.searchParams.set("dateTo", today);
      const response = await fetch(url, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Configured match provider returned HTTP " + response.status);
      const payload = await response.json();
      if (!Array.isArray(payload.matches)) throw new Error("Configured provider returned an unexpected response");
      matches = payload.matches;
      providerName = "Configured provider";
    } else {
      matches = await getOpenLigaMatches();
      providerName = "OpenLigaDB";
    }
    renderMatches(filterMatches(matches), providerName);
  } catch (error) {
    showMessage("Match data temporarily unavailable", error.message + ". The page will not display invented scores. Please try again later.", "Connection error");
  }
}

filters.forEach((filter) => filter.addEventListener("change", loadMatches));
loadMatches();
