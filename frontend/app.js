"use strict";

document.getElementById("year").textContent = String(new Date().getFullYear());

const sportFilter = document.getElementById("sport");
const regionFilter = document.getElementById("region");
const competitionFilter = document.getElementById("competition");
const statusNode = document.querySelector("#matches .status");
const matchArea = document.querySelector(".empty-state");
const endpoint = window.PRYNCE_CONFIG?.matchesEndpoint?.trim();
const season = new Date().getFullYear();
const LEAGUES_URL = `https://api.openligadb.de/getavailableleagues/${season}`;
const CACHE_TTL_MS = 5 * 60 * 1000;
let availableLeagues = [];
let loadedMatches = [];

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
  if (result.pointsTeam1 == null || result.pointsTeam2 == null) return null;
  return { home: result.pointsTeam1, away: result.pointsTeam2 };
}

function normaliseMatch(match, league) {
  const score = latestScore(match);
  return {
    home: match.team1?.teamName || "Home team",
    away: match.team2?.teamName || "Away team",
    competition: match.leagueName || league?.leagueName || "Competition",
    country: "",
    leagueShortcut: match.leagueShortcut || league?.leagueShortcut || "",
    kickoff_at: match.matchDateTimeUTC || match.matchDateTime || null,
    status: match.matchIsFinished === true || String(match.matchIsFinished).toLowerCase() === "true" || String(match.status || match.matchStatus || "").toLowerCase() === "finished" ? "Finished" : (match.matchIsRunning === true || String(match.matchIsRunning).toLowerCase() === "true" || match.isLive === true || ["live","in_play","in-play"].includes(String(match.status || match.matchStatus || "").toLowerCase())) ? "Live" : "Scheduled / result pending",
    home_score: score?.home ?? null,
    away_score: score?.away ?? null
  };
}

function renderMatches(matches, providerName) {
  matchArea.replaceChildren();
  if (!matches.length) {
    showMessage("No fixtures in this date window", "The selected competition has no returned fixtures in the next or previous seven days. Choose another competition or date window.", providerName);
    return;
  }
  const list = document.createElement("div");
  list.className = "match-list";
  matches.forEach((match) => {
    const card = document.createElement("article");
    card.className = "match-card";

    const header = document.createElement("div");
    header.className = "match-card-header";
    const competition = document.createElement("p");
    competition.className = "match-competition";
    competition.textContent = match.competition;
    const state = document.createElement("span");
    state.className = "match-state";
    state.textContent = match.status === "Finished" ? "FULL TIME" : match.status === "Live" ? "● LIVE NOW" : "FIXTURE";
    header.append(competition, state);

    const matchup = document.createElement("div");
    matchup.className = "match-card-matchup";
    const home = document.createElement("div");
    home.className = "match-team";
    const homeName = document.createElement("strong");
    homeName.textContent = match.home;
    home.append(homeName);

    const scoreboard = document.createElement("div");
    scoreboard.className = "match-scoreboard";
    scoreboard.setAttribute("aria-label", match.home_score == null || match.away_score == null
      ? "Match fixture"
      : "Score " + match.home_score + " to " + match.away_score);
    const score = document.createElement("strong");
    score.textContent = match.home_score == null || match.away_score == null
      ? "VS"
      : match.home_score + " – " + match.away_score;
    scoreboard.append(score);

    const away = document.createElement("div");
    away.className = "match-team match-team-away";
    const awayName = document.createElement("strong");
    awayName.textContent = match.away;
    away.append(awayName);
    matchup.append(home, scoreboard, away);

    const footer = document.createElement("div");
    footer.className = "match-card-footer";
    const date = document.createElement("time");
    date.className = "match-detail";
    if (match.kickoff_at) {
      const kickoff = new Date(match.kickoff_at);
      if (!Number.isNaN(kickoff.getTime())) date.dateTime = kickoff.toISOString();
      date.textContent = Number.isNaN(kickoff.getTime())
        ? "Kick-off time unavailable"
        : kickoff.toLocaleString();
    } else {
      date.textContent = "Kick-off time unavailable";
    }
    const resultState = document.createElement("span");
    resultState.className = "match-result-state";
    resultState.textContent = match.status === "Live" ? "LIVE NOW · provider-confirmed" : match.status;
    footer.append(date, resultState);

    card.append(header, matchup, footer);
    list.append(card);
  });
  matchArea.append(list);
  setStatus(matches.length + " fixtures · " + providerName);
}

function filterMatches(matches) {
  const selectedSport = sportFilter.value;
  const selectedRegion = regionFilter.value;
  const selectedCompetition = competitionFilter.value;
  const now = Date.now();
  const from = now - 7 * 24 * 60 * 60 * 1000;
  const to = now + 7 * 24 * 60 * 60 * 1000;
  return matches.filter((match) => {
    const date = match.kickoff_at ? new Date(match.kickoff_at).getTime() : NaN;
    const dateOK = Number.isFinite(date) && date >= from && date <= to;
    const regionOK = selectedRegion === "all" || selectedRegion === "Worldwide";
    const competitionOK = selectedCompetition === "all" || selectedCompetition === match.leagueShortcut;
    const sportOK = selectedSport === "all" || selectedSport === "Football";
    return dateOK && regionOK && competitionOK && sportOK;
  });
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Sports data source returned HTTP " + response.status);
  return response.json();
}

async function discoverLeagues() {
  const cacheKey = "prynce-sport-leagues-" + season;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
    if (cached && Date.now() - cached.savedAt < CACHE_TTL_MS && Array.isArray(cached.leagues)) {
      return cached.leagues;
    }
  } catch (_) {}
  const payload = await fetchJson(LEAGUES_URL);
  if (!Array.isArray(payload)) throw new Error("League directory returned an unexpected response");
  const unique = new Map();
  payload.forEach((league) => {
    const shortcut = league.leagueShortcut || league.LeagueShortcut;
    const name = league.leagueName || league.LeagueName;
    if (shortcut && name) unique.set(shortcut, {
      leagueShortcut: shortcut,
      leagueName: name,
      leagueSeason: Number(league.leagueSeason || league.LeagueSeason || season)
    });
  });
  const leagues = Array.from(unique.values()).sort((a, b) => a.leagueName.localeCompare(b.leagueName));
  try { sessionStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), leagues })); } catch (_) {}
  return leagues;
}

function populateCompetitionFilter(leagues) {
  const previous = competitionFilter.value;
  competitionFilter.replaceChildren();
  const all = document.createElement("option");
  all.value = "all";
  all.textContent = "All discovered competitions";
  competitionFilter.append(all);
  leagues.forEach((league) => {
    const option = document.createElement("option");
    option.value = league.leagueShortcut;
    option.textContent = league.leagueName;
    competitionFilter.append(option);
  });
  const preferred = leagues.find((league) => league.leagueShortcut === previous) ||
    leagues.find((league) => league.leagueShortcut === "bl1") || leagues[0];
  if (preferred) competitionFilter.value = preferred.leagueShortcut;
}

async function loadSelectedLeague() {
  if (endpoint) {
    const url = new URL(endpoint);
    const today = new Date().toISOString().slice(0, 10);
    url.searchParams.set("dateFrom", today);
    url.searchParams.set("dateTo", today);
    const payload = await fetchJson(url);
    if (!Array.isArray(payload.matches)) throw new Error("Configured provider returned an unexpected response");
    loadedMatches = payload.matches;
    renderMatches(filterMatches(loadedMatches), "Configured provider");
    return;
  }
  const shortcut = competitionFilter.value;
  const league = availableLeagues.find((item) => item.leagueShortcut === shortcut);
  if (!league) {
    showMessage("Choose a competition", "Select a competition from the directory to load its fixtures.", "Directory ready");
    return;
  }
  const cacheKey = "prynce-sport-matches-" + shortcut + "-" + league.leagueSeason;
  let rawMatches;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
    if (cached && Date.now() - cached.savedAt < CACHE_TTL_MS && Array.isArray(cached.matches)) {
      rawMatches = cached.matches;
    }
  } catch (_) {}
  if (!rawMatches) {
    rawMatches = await fetchJson(`https://api.openligadb.de/getmatchdata/${encodeURIComponent(shortcut)}/${league.leagueSeason}`);
    if (!Array.isArray(rawMatches)) throw new Error("Fixture feed returned an unexpected response");
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), matches: rawMatches })); } catch (_) {}
  }
  loadedMatches = rawMatches.map((match) => normaliseMatch(match, league));
  renderMatches(filterMatches(loadedMatches), "OpenLigaDB");
}

async function loadMatches() {
  setStatus("Connecting…");
  try {
    if (!endpoint && !availableLeagues.length) {
      availableLeagues = await discoverLeagues();
      populateCompetitionFilter(availableLeagues);
    }
    await loadSelectedLeague();
  } catch (error) {
    showMessage("Match data temporarily unavailable", error.message + ". The page will not display invented fixtures or scores. Please try again later.", "Connection error");
  }
}

[ sportFilter, regionFilter, competitionFilter ].forEach((filter) => filter.addEventListener("change", loadMatches));
loadMatches();
