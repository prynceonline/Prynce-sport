"use strict";

document.getElementById("year").textContent = String(new Date().getFullYear());

const filters = ["sport", "region", "competition"].map((id) => document.getElementById(id));
const statusNode = document.querySelector(".status");
const matchArea = document.querySelector(".empty-state");
const endpoint = window.PRYNCE_CONFIG?.matchesEndpoint?.trim();

function showMessage(title, message, statusText) {
  matchArea.replaceChildren();
  const heading = document.createElement("h3");
  heading.textContent = title;
  const paragraph = document.createElement("p");
  paragraph.textContent = message;
  matchArea.append(heading, paragraph);
  statusNode.lastChild.textContent = " " + statusText;
}

function renderMatches(matches) {
  matchArea.replaceChildren();
  if (!matches.length) {
    showMessage("No matches found", "There are no fixtures for these filters and dates from the connected provider.", "Provider connected");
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
  statusNode.lastChild.textContent = " " + matches.length + " fixtures loaded";
}

async function loadMatches() {
  if (!endpoint) {
    showMessage("Match data connection not configured", "The match-data API is prepared, but a Supabase project and provider credentials must be configured before real fixtures can load.", "Setup required");
    return;
  }
  statusNode.lastChild.textContent = " Connecting…";
  try {
    const url = new URL(endpoint);
    const today = new Date().toISOString().slice(0, 10);
    url.searchParams.set("dateFrom", today);
    url.searchParams.set("dateTo", today);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("Match provider returned HTTP " + response.status);
    const payload = await response.json();
    if (!Array.isArray(payload.matches)) throw new Error("Unexpected match-data response");
    const selectedSport = document.getElementById("sport").value;
    const selectedRegion = document.getElementById("region").value;
    const selectedCompetition = document.getElementById("competition").value;
    const matches = payload.matches.filter((match) => {
      const competition = String(match.competition || "").toLowerCase();
      const country = String(match.country || "").toLowerCase();
      const regionOK = selectedRegion === "all" ||
        (selectedRegion === "Ghana" ? country.includes("ghana") : selectedRegion === "Europe" ? /europe|england|germany|spain|italy|france/.test(country) : country.includes(selectedRegion.toLowerCase()));
      const competitionOK = selectedCompetition === "all" || competition.includes(selectedCompetition.toLowerCase());
      const sportOK = selectedSport === "all" || selectedSport === "Football";
      return regionOK && competitionOK && sportOK;
    });
    renderMatches(matches);
  } catch (error) {
    showMessage("Match data temporarily unavailable", error.message + ". Please try again later.", "Connection error");
  }
}

filters.forEach((filter) => filter.addEventListener("change", loadMatches));
loadMatches();