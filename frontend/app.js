"use strict";

const yearNode = document.getElementById("year");
if (yearNode) yearNode.textContent = String(new Date().getFullYear());

const sportFilter = document.getElementById("sport");
const regionFilter = document.getElementById("region");
const competitionFilter = document.getElementById("competition");
const statusNode = document.querySelector("#matches .status");
const matchArea = document.querySelector(".empty-state");
const matchViewButtons = [...document.querySelectorAll("[data-match-view]")];
const matchCountNode = document.getElementById("match-count");
const scheduledCountNode = document.getElementById("scheduled-count");
const finishedCountNode = document.getElementById("finished-count");
const refreshButton = document.getElementById("refresh-matches");
let activeMatchView = "all";
const endpoint = window.PRYNCE_CONFIG?.matchesEndpoint?.trim();
const currentDate = new Date();
const season = currentDate.getMonth() < 6 ? currentDate.getFullYear() - 1 : currentDate.getFullYear();
const LEAGUES_URL = `https://api.openligadb.de/getavailableleagues/${season}`;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MATCH_CACHE_TTL_MS = 45 * 1000;
let availableLeagues = [];
let loadedMatches = [];

function setMatchStatus(message) {
  if (statusNode?.lastChild) statusNode.lastChild.textContent = " " + message;
}

function updateMatchSummary(matches) {
  const finished = matches.filter((match) => match.status === "Finished").length;
  if (matchCountNode) matchCountNode.textContent = String(matches.length);
  if (scheduledCountNode) scheduledCountNode.textContent = String(matches.length - finished);
  if (finishedCountNode) finishedCountNode.textContent = String(finished);
}

function renderHomeMatchPreview(matches) {
  const root = document.getElementById("home-match-cards");
  const state = document.getElementById("home-match-status");
  if (!root) return;
  root.replaceChildren();
  const now = Date.now();
  const usable = (Array.isArray(matches) ? matches : []).filter((match) => match.home && match.away);
  const live = usable.filter((match) => match.status === "Live")
    .sort((a, b) => String(a.competition || "").localeCompare(String(b.competition || "")));
  const featured = live.slice(0, 6);
  if (!featured.length) {
    if (state) state.textContent = "NO PROVIDER-CONFIRMED LIVE MATCHES";
    const empty = document.createElement("p");
    empty.className = "home-match-empty";
    empty.textContent = "No provider-confirmed live games are available in this feed right now. Upcoming fixtures and recorded highlights are kept separate from live matches.";
    root.append(empty);
    return;
  }
  if (state) state.textContent = live.length + " LIVE NOW";
  featured.forEach((match) => {
    const isLive = match.status === "Live";
    const card = document.createElement("article");
    card.className = "home-match-card";
    const competition = document.createElement("p");
    competition.className = "home-match-competition";
    competition.textContent = match.competition || "Football";
    const status = document.createElement("span");
    status.className = "home-match-state" + (isLive ? " is-live" : "");
    status.textContent = isLive ? "● LIVE NOW" : "UPCOMING · NOT LIVE";
    const artwork = document.createElement("div");
    artwork.className = "home-match-art";
    const addCrest = (url, name) => {
      if (!url || typeof url !== "string") return;
      try {
        const parsed = new URL(url, window.location.href);
        if (!["https:", "http:"].includes(parsed.protocol)) return;
        const image = document.createElement("img");
        image.className = "home-team-art";
        image.src = parsed.href;
        image.alt = name + " crest";
        image.loading = "lazy";
        image.decoding = "async";
        image.referrerPolicy = "no-referrer";
        image.onerror = () => image.remove();
        artwork.append(image);
      } catch (_) {}
    };
    addCrest(match.homeLogo, match.home);
    const versus = document.createElement("span");
    versus.className = "home-match-versus";
    versus.textContent = "VS";
    artwork.append(versus);
    addCrest(match.awayLogo, match.away);
    const matchup = document.createElement("div");
    matchup.className = "home-match-matchup";
    const home = document.createElement("b");
    home.textContent = match.home;
    const score = document.createElement("strong");
    score.textContent = isLive && match.home_score != null && match.away_score != null ? match.home_score + " – " + match.away_score : "VS";
    const away = document.createElement("b");
    away.textContent = match.away;
    matchup.append(home, score, away);
    const time = document.createElement("small");
    time.className = "home-match-time";
    time.textContent = isLive ? "Live status supplied by the match data provider" : "Kick-off · " + new Date(match.kickoff_at).toLocaleString(undefined, { weekday:"short", day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" }) + " · Broadcast availability varies by rights-holder";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "home-match-play";
    play.textContent = isLive ? "OPEN LIVE TV PLAYER ▶" : "OPEN SPORTYTV CHANNEL ▶";
    play.setAttribute("aria-label", "OPEN LIVE TV PLAYER for " + match.home + " versus " + match.away);
    play.addEventListener("click", () => window.dispatchEvent(new CustomEvent("prynce:play-live-match", { detail: { home: match.home, away: match.away, competition: match.competition } })));
    card.append(competition, status, artwork, matchup, time, play);
    root.append(card);
  });
}
function showMessage(title, message, statusText) {
  renderHomeMatchPreview([]);
  if (!matchArea) return;
  matchArea.replaceChildren();
  const heading = document.createElement("h3");
  heading.textContent = title;
  const paragraph = document.createElement("p");
  paragraph.textContent = message;
  matchArea.append(heading, paragraph);
  setMatchStatus(statusText);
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
    matchId: match.matchID || match.matchId || null,
    home: match.team1?.teamName || match.home || "Home team",
    away: match.team2?.teamName || match.away || "Away team",
    homeLogo: match.team1?.teamIconUrl || match.team1?.teamLogoUrl || match.homeLogo || match.home_logo || "",
    awayLogo: match.team2?.teamIconUrl || match.team2?.teamLogoUrl || match.awayLogo || match.away_logo || "",
    competition: match.leagueName || league?.leagueName || match.competition || "Competition",
    country: "",
    leagueShortcut: match.leagueShortcut || league?.leagueShortcut || "",
    kickoff_at: match.matchDateTimeUTC || match.matchDateTime || null,
    status: (match.matchIsFinished === true || String(match.matchIsFinished).toLowerCase() === "true" || String(match.status || match.matchStatus || "").toLowerCase() === "finished")
      ? "Finished"
      : (match.matchIsRunning === true || String(match.matchIsRunning).toLowerCase() === "true" || match.isLive === true || ["live", "in_play", "in-play"].includes(String(match.status || match.matchStatus || "").toLowerCase()))
        ? "Live" : "Scheduled / result pending",
    home_score: score?.home ?? null,
    away_score: score?.away ?? null
  };
}


function renderFixtureSpotlight(matches) {
  const root = document.getElementById("fixture-spotlight");
  if (!root) return;
  const state = document.getElementById("spotlight-state");
  const competition = document.getElementById("spotlight-competition");
  const title = document.getElementById("fixture-spotlight-title");
  const note = document.getElementById("spotlight-note");
  const matchup = document.getElementById("spotlight-matchup");
  const availability = document.getElementById("spotlight-availability");
  const usable = matches.filter((match) => match.home && match.away && match.kickoff_at && !Number.isNaN(new Date(match.kickoff_at).getTime()));
  const next = usable.find((match) => match.status !== "Finished") || usable[0];
  if (!next) {
    state.textContent = "MATCHDAY SPOTLIGHT";
    competition.textContent = "Your selected competition";
    title.textContent = "Your matchday. Your front row seat.";
    note.textContent = "No fixture with complete team and kickoff details is available in the current date window.";
    matchup.replaceChildren();
    availability.textContent = "Fixture and broadcast details appear only when verified data is returned.";
    return;
  }
  const kickoff = new Date(next.kickoff_at);
  const isFinished = next.status === "Finished";
  state.textContent = isFinished ? "FULL TIME · VERIFIED RESULT" : "UPCOMING FIXTURE";
  competition.textContent = next.competition || "Football";
  title.textContent = next.home + " vs " + next.away;
  note.textContent = (isFinished ? "Completed fixture · " : "Kick-off · ") + kickoff.toLocaleString(undefined, { weekday:"short", day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" });
  matchup.replaceChildren();
  function teamNode(name, logoUrl) {
    const team = document.createElement("div");
    team.className = "fixture-team";
    const crest = document.createElement("span");
    crest.className = "fixture-team-crest";
    const initials = String(name).trim().split(/\s+/).slice(0,2).map((part)=>part[0]).join("").toUpperCase();
    crest.textContent = initials || "FC";
    if (typeof logoUrl === "string" && /^https?:\/\//i.test(logoUrl)) {
      const image = document.createElement("img");
      image.src = logoUrl; image.alt = ""; image.width = 80; image.height = 80; image.loading = "lazy"; image.decoding = "async"; image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => image.remove(), { once:true });
      crest.replaceChildren(image);
    }
    const label = document.createElement("b"); label.textContent = name;
    team.append(crest,label); return team;
  }
  const versus = document.createElement("span"); versus.className = "fixture-versus"; versus.textContent = isFinished && next.home_score != null && next.away_score != null ? next.home_score + " – " + next.away_score : "VS";
  matchup.append(teamNode(next.home,next.homeLogo),versus,teamNode(next.away,next.awayLogo));
  availability.textContent = "Official watch availability varies by match, country and rights-holder. Check authorised destinations before kickoff.";
}

function renderMatches(matches, providerName) {
  renderHomeMatchPreview(matches);
  if (!matchArea) return;
  matchArea.replaceChildren();
  updateMatchSummary(matches);
  renderFixtureSpotlight(matches);
  renderMatchRecaps(loadedMatches);
  if (!matches.length) {
    showMessage("No fixtures in this date window", "The selected competition has no returned fixtures in the next or previous seven days. Choose another competition or date window.", providerName);
    return;
  }
  const list = document.createElement("div");
  list.className = "match-list";
  const visibleMatches = matches.filter((match) => activeMatchView === "all" || (activeMatchView === "finished" ? match.status === "Finished" : match.status !== "Finished"));
  if (!visibleMatches.length) {
    showMessage(activeMatchView === "finished" ? "No completed matches in this window" : activeMatchView === "scheduled" ? "No scheduled matches in this window" : "No fixtures in this date window", "Try another competition or switch the match filter. The dashboard only displays fixtures and results returned by the provider.", providerName);
    return;
  }
  visibleMatches.forEach((match) => {
    const card = document.createElement("article");
    card.className = "match-card";

    const header = document.createElement("div");
    header.className = "match-card-header";
    const competition = document.createElement("p");
    competition.className = "match-competition";
    competition.textContent = match.competition;
    const state = document.createElement("span");
    state.className = "match-state";
    state.textContent = match.status === "Live" ? "LIVE NOW" : match.status === "Finished" ? "FULL TIME" : "SCHEDULED";
    header.append(competition, state);

    const matchup = document.createElement("div");
    matchup.className = "match-card-matchup";
    function createTeamNode(name, logoUrl, isAway) {
      const team = document.createElement("div");
      team.className = "match-team" + (isAway ? " match-team-away" : "");
      const crest = document.createElement("span");
      crest.className = "team-crest";
      crest.setAttribute("aria-hidden", "true");
      const initials = String(name || "Team").trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase();
      crest.textContent = initials || "FC";
      if (typeof logoUrl === "string" && /^https?:\/\//i.test(logoUrl)) {
        const image = document.createElement("img");
        image.src = logoUrl;
        image.alt = "";
        image.width = 42;
        image.height = 42;
        image.loading = "lazy";
        image.decoding = "async";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => image.remove(), { once: true });
        crest.append(image);
      }
      const teamName = document.createElement("strong");
      teamName.textContent = name || "Team";
      team.append(crest, teamName);
      return team;
    }

    const home = createTeamNode(match.home, match.homeLogo || match.home_logo || match.team1?.teamIconUrl, false);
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
    const away = createTeamNode(match.away, match.awayLogo || match.away_logo || match.team2?.teamIconUrl, true);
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
    resultState.textContent = match.status;
    const watchLink = document.createElement("a");
    watchLink.className = "match-watch-link";
    watchLink.href = "./live.html#channels";
    watchLink.textContent = "Official watch options ↗";
    watchLink.setAttribute("aria-label", "Find official watch options for " + match.home + " versus " + match.away);
    footer.append(date, resultState, watchLink);
    if (match.status === "Finished") {
      const recapLink = document.createElement("a");
      recapLink.className = "match-recap-link";
      recapLink.href = buildOfficialRecapSearch(match);
      recapLink.target = "_blank";
      recapLink.rel = "noopener noreferrer";
      recapLink.textContent = "Find official highlights ↗";
      recapLink.setAttribute("aria-label", "Search official highlights for " + match.home + " versus " + match.away);
      footer.append(recapLink);
    }

    card.append(header, matchup, footer);
    list.append(card);
  });
  matchArea.append(list);
  setMatchStatus(visibleMatches.length + " of " + matches.length + " matches · " + providerName);
}

function buildOfficialRecapSearch(match) {
  const query = [match.home, match.away, match.competition, "official highlights full match replay"].filter(Boolean).join(" ");
  return "https://www.youtube.com/results?search_query=" + encodeURIComponent(query);
}

function renderMatchRecaps(matches) {
  const grid = document.getElementById("recap-grid");
  const summary = document.getElementById("recap-summary");
  if (!grid || !summary) return;
  const finished = matches
    .filter((match) => match.status === "Finished" && match.kickoff_at && Number.isFinite(new Date(match.kickoff_at).getTime()) && new Date(match.kickoff_at).getTime() <= Date.now() && new Date(match.kickoff_at).getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000)
    .sort((a, b) => new Date(b.kickoff_at).getTime() - new Date(a.kickoff_at).getTime())
    .slice(0, 8);
  grid.replaceChildren();
  summary.textContent = finished.length
    ? finished.length + " completed " + (finished.length === 1 ? "match" : "matches") + " · newest first"
    : "No completed matches returned yet for this competition.";
  if (!finished.length) {
    const empty = document.createElement("div");
    empty.className = "recap-empty";
    const icon = document.createElement("span"); icon.setAttribute("aria-hidden", "true"); icon.textContent = "▶";
    const title = document.createElement("b"); title.textContent = "Your match recaps will appear here";
    const note = document.createElement("p"); note.textContent = "Completed results are added automatically when the selected competition feed marks a match as finished.";
    empty.append(icon, title, note); grid.append(empty); return;
  }
  finished.forEach((match) => {
    const card = document.createElement("article");
    card.className = "recap-card";
    const top = document.createElement("div"); top.className = "recap-card-top";
    const competition = document.createElement("span"); competition.className = "recap-competition"; competition.textContent = match.competition || "Football";
    const status = document.createElement("span"); status.className = "recap-status"; status.textContent = "FULL TIME";
    top.append(competition, status);
    const matchup = document.createElement("div"); matchup.className = "recap-matchup";
    const home = document.createElement("b"); home.textContent = match.home;
    const score = document.createElement("strong"); score.textContent = match.home_score == null || match.away_score == null ? "FT" : match.home_score + " – " + match.away_score;
    const away = document.createElement("b"); away.textContent = match.away;
    matchup.append(home, score, away);
    const date = document.createElement("time"); date.className = "recap-date";
    const kickoff = new Date(match.kickoff_at); date.dateTime = kickoff.toISOString(); date.textContent = kickoff.toLocaleDateString(undefined, { day:"numeric", month:"short", year:"numeric" });
    const action = document.createElement("a"); action.className = "recap-watch"; action.href = buildOfficialRecapSearch(match); action.target = "_blank"; action.rel = "noopener noreferrer"; action.textContent = "Find official recap ▶";
    action.setAttribute("aria-label", "Find official highlights or replay for " + match.home + " versus " + match.away);
    const directoryAction = document.createElement("a");
    directoryAction.className = "recap-watch recap-directory";
    directoryAction.href = "https://1highlight.com/";
    directoryAction.target = "_blank";
    directoryAction.rel = "noopener noreferrer";
    directoryAction.textContent = "Browse free official videos ↗";
    directoryAction.setAttribute("aria-label", "Browse free official football and basketball videos");
    card.append(top, matchup, date, action, directoryAction); grid.append(card);
  });
}

function filterMatches(matches) {
  const selectedSport = sportFilter?.value || "all";
  const selectedRegion = regionFilter?.value || "all";
  const selectedCompetition = competitionFilter?.value || "all";
  const now = Date.now();
  const from = now - 30 * 24 * 60 * 60 * 1000;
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
    const sportId = Number(league.sport?.sportId || league.Sport?.SportId || 0);
    const seasonName = String(name || "").trim();
    const isTestEntry = /test|selbsteinschaetzung|inputtest/i.test(seasonName + " " + shortcut);
    if (shortcut && seasonName.length >= 4 && [1, 79].includes(sportId) && !isTestEntry) unique.set(shortcut, {
      leagueShortcut: shortcut,
      leagueName: seasonName,
      leagueSeason: Number(league.leagueSeason || league.LeagueSeason || season)
    });
  });
  const priority = ["pl", "ucl", "bl1", "pd", "sa", "fl1", "ded", "ppl", "el", "cl"];
  const rank = (league) => {
    const index = priority.indexOf(String(league.leagueShortcut || "").toLowerCase());
    return index < 0 ? priority.length : index;
  };
  const leagues = Array.from(unique.values()).sort((a, b) =>
    rank(a) - rank(b) || a.leagueName.localeCompare(b.leagueName));
  try { sessionStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), leagues })); } catch (_) {}
  return leagues;
}

function populateCompetitionFilter(leagues) {
  if (!competitionFilter) return;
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
    leagues.find((league) => league.leagueShortcut === "pl") ||
    leagues.find((league) => league.leagueShortcut === "ucl") ||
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
  if (!competitionFilter) {
    const liveLeagueSet = availableLeagues.slice(0, 36);
    const results = await Promise.allSettled(liveLeagueSet.map(async (league) => {
      const url = "https://api.openligadb.de/getmatchdata/" + encodeURIComponent(league.leagueShortcut) + "/" + league.leagueSeason;
      const payload = await fetchJson(url);
      if (!Array.isArray(payload)) throw new Error("Invalid match response for " + league.leagueName);
      return payload.map((match) => normaliseMatch(match, league));
    }));
    loadedMatches = results.filter((result) => result.status === "fulfilled").flatMap((result) => result.value);
    renderMatches(filterMatches(loadedMatches), "OpenLigaDB · multi-competition");
    return;
  }
  const shortcut = competitionFilter.value;
  const league = availableLeagues.find((item) => item.leagueShortcut === shortcut);
  if (!league) {
    showMessage("Live match feed unavailable", "The provider has not returned a competition feed. The app will not invent matches.", "Directory ready");
    return;
  }
  const cacheKey = "prynce-sport-matches-" + shortcut + "-" + league.leagueSeason;
  let rawMatches;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
    if (cached && Date.now() - cached.savedAt < MATCH_CACHE_TTL_MS && Array.isArray(cached.matches)) rawMatches = cached.matches;
  } catch (_) {}
  if (!rawMatches) {
    const url = "https://api.openligadb.de/getmatchdata/" + encodeURIComponent(shortcut) + "/" + league.leagueSeason;
    rawMatches = await fetchJson(url);
    if (!Array.isArray(rawMatches)) throw new Error("Fixture feed returned an unexpected response");
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), matches: rawMatches })); } catch (_) {}
  }
  loadedMatches = rawMatches.map((match) => normaliseMatch(match, league));
  renderMatches(filterMatches(loadedMatches), "OpenLigaDB");
}

async function loadMatches() {
  if (refreshButton) { refreshButton.disabled = true; refreshButton.setAttribute("aria-busy", "true"); }
  setMatchStatus("Connecting…");
  try {
    if (!endpoint && !availableLeagues.length) {
      availableLeagues = await discoverLeagues();
      populateCompetitionFilter(availableLeagues);
    }
    await loadSelectedLeague();
  } catch (error) {
    showMessage("Match data temporarily unavailable", error.message + ". The page will not display invented fixtures or scores. Please try again later.", "Connection error");
  } finally {
    if (refreshButton) { refreshButton.disabled = false; refreshButton.removeAttribute("aria-busy"); }
  }
}

matchViewButtons.forEach((button) => button.addEventListener("click", () => {
  activeMatchView = button.dataset.matchView || "all";
  matchViewButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
  renderMatches(filterMatches(loadedMatches), endpoint ? "Configured provider" : "OpenLigaDB");
}));
window.addEventListener("prynce:refresh-matches", () => {
  try {
    sessionStorage.removeItem("prynce-sport-leagues-" + season);
    availableLeagues.forEach((league) => sessionStorage.removeItem("prynce-sport-matches-" + league.leagueShortcut + "-" + league.leagueSeason));
  } catch (_) {}
  availableLeagues = [];
  loadMatches();
});
refreshButton?.addEventListener("click", () => {
  try {
    sessionStorage.removeItem("prynce-sport-leagues-" + season);
    const league = availableLeagues.find((item) => item.leagueShortcut === competitionFilter.value);
    if (league) sessionStorage.removeItem("prynce-sport-matches-" + league.leagueShortcut + "-" + league.leagueSeason);
  } catch (_) {}
  loadMatches();
});

[ sportFilter, regionFilter, competitionFilter ].filter(Boolean).forEach((filter) => filter.addEventListener("change", loadMatches));
loadMatches();

// Keep homepage scores current without repeatedly polling while the app is in the background.
window.setInterval(() => {
  if (document.visibilityState === "visible" && !refreshButton?.disabled) loadMatches();
}, 60 * 1000);


/* One search field makes the existing real-photo discovery rails easier to explore. */
const discoveryInput = document.getElementById("sport-discovery-query");
const discoveryStatus = document.getElementById("sport-discovery-status");
const discoveryCards = [...document.querySelectorAll(".sport-launch-card, .broadcast-card, .global-sport-card")];
function filterDiscoveryCards() {
  if (!discoveryInput || !discoveryStatus) return;
  const query = discoveryInput.value.trim().toLocaleLowerCase();
  let visible = 0;
  discoveryCards.forEach((card) => {
    const matches = !query || card.textContent.toLocaleLowerCase().includes(query) ||
      [...card.querySelectorAll("img[alt]")].some((image) => image.alt.toLocaleLowerCase().includes(query));
    card.hidden = !matches;
    if (matches) visible += 1;
  });
  discoveryStatus.textContent = query
    ? visible + " matching cards across sports, competitions and official watch destinations."
    : "Explore the cards below or search across sports, competitions and watch destinations.";
}
discoveryInput?.addEventListener("input", filterDiscoveryCards);


/* TikTok creator LIVE hand-off and official post embeds.
   TikTok LIVE itself is not exposed as a general embeddable stream by the public Embed Player. */
(() => {
  const handleInput = document.getElementById("tiktok-creator-handle");
  const openLiveButton = document.getElementById("open-tiktok-creator-live");
  const liveStatus = document.getElementById("tiktok-live-status");
  const postInput = document.getElementById("tiktok-highlight-url");
  const autoplayInput = document.getElementById("tiktok-highlight-autoplay");
  const savePostButton = document.getElementById("save-tiktok-highlight");
  const postStatus = document.getElementById("tiktok-highlight-status");
  const player = document.getElementById("tiktok-highlight-player");
  if (!handleInput || !openLiveButton || !postInput || !savePostButton || !player) return;

  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch (_) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); return true; } catch (_) { return false; } }
  };
  const cleanHandle = (value) => value.trim().replace(/^@/, "");
  const validHandle = (value) => /^[A-Za-z0-9._]{2,24}$/.test(value);
  const videoIdFromUrl = (value) => {
    try {
      const url = new URL(value.trim());
      if (url.protocol !== "https:" || !/(^|\.)tiktok\.com$/i.test(url.hostname)) return null;
      const match = url.pathname.match(/^\/@[A-Za-z0-9._]+\/video\/(\d+)\/?$/);
      return match ? match[1] : null;
    } catch (_) { return null; }
  };
  const mountOfficialPost = (videoId, autoplay) => {
    player.replaceChildren();
    const frame = document.createElement("iframe");
    frame.title = "Official TikTok match highlight";
    frame.src = "https://www.tiktok.com/player/v1/" + encodeURIComponent(videoId) +
      "?controls=1&description=1&autoplay=" + (autoplay ? "1" : "0") + "&muted=" + (autoplay ? "1" : "0");
    frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    frame.allowFullscreen = true;
    frame.loading = "eager";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    player.append(frame);
    player.hidden = false;
  };

  openLiveButton.addEventListener("click", () => {
    const handle = cleanHandle(handleInput.value);
    if (!validHandle(handle)) {
      liveStatus.textContent = "Enter a TikTok username using letters, numbers, dots or underscores.";
      handleInput.focus();
      return;
    }
    const destination = "https://www.tiktok.com/@" + encodeURIComponent(handle) + "/live";
    liveStatus.textContent = "Opening @" + handle + " on TikTok. The creator must be live for a broadcast to appear.";
    window.open(destination, "_blank", "noopener,noreferrer");
  });

  savePostButton.addEventListener("click", () => {
    const videoId = videoIdFromUrl(postInput.value);
    if (!videoId) {
      postStatus.textContent = "That link is not a supported public TikTok video post. Use a URL like tiktok.com/@creator/video/123456789.";
      postInput.focus();
      return;
    }
    const autoplay = Boolean(autoplayInput?.checked);
    const saved = storage.set("prynce-sport-tiktok-highlight", videoId) &&
      storage.set("prynce-sport-tiktok-highlight-autoplay", autoplay ? "1" : "0");
    mountOfficialPost(videoId, autoplay);
    postStatus.textContent = saved
      ? "Official TikTok highlight connected on this device." + (autoplay ? " Muted autoplay is enabled for future visits." : " Autoplay is off.")
      : "Highlight is playing for this visit, but this browser could not save your preference.";
  });

  const savedId = storage.get("prynce-sport-tiktok-highlight");
  const savedAutoplay = storage.get("prynce-sport-tiktok-highlight-autoplay") === "1";
  if (savedId && /^\d{8,25}$/.test(savedId)) {
    postInput.value = "https://www.tiktok.com/player/v1/" + savedId;
    if (autoplayInput) autoplayInput.checked = savedAutoplay;
    if (savedAutoplay) {
      mountOfficialPost(savedId, true);
      postStatus.textContent = "Your saved official highlight is loading muted.";
    } else {
      postStatus.textContent = "Your saved highlight is ready. Press Save highlight and play to watch.";
    }
  }
})();
