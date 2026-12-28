// PRYNCE SPORT match discovery endpoint.
// Configure FOOTBALL_DATA_TOKEN as a Supabase secret to enable football-data.org.
// OpenLigaDB is a limited-coverage community dataset; it is not a worldwide live feed.
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

type MatchRecord = {
  provider: string;
  provider_fixture_id: string;
  competition: string;
  country: string | null;
  home: string;
  away: string;
  kickoff_at: string | null;
  status: string;
  home_score: number | null;
  away_score: number | null;
  minute: number | null;
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function toStatus(status: string | undefined): string {
  const value = (status ?? "").toUpperCase();
  if (["LIVE", "IN_PLAY"].includes(value)) return "LIVE";
  if (value === "PAUSED") return "PAUSED";
  if (["FINISHED", "AWARDED"].includes(value)) return "FINISHED";
  if (value === "POSTPONED") return "POSTPONED";
  if (value === "SUSPENDED") return "SUSPENDED";
  if (value === "CANCELLED") return "CANCELLED";
  if (["TIMED", "SCHEDULED"].includes(value)) return "SCHEDULED";
  return "UNKNOWN";
}

async function footballData(dateFrom: string, dateTo: string): Promise<MatchRecord[]> {
  const token = Deno.env.get("FOOTBALL_DATA_TOKEN");
  if (!token) throw new Error("FOOTBALL_DATA_TOKEN is not configured");
  const url = new URL("https://api.football-data.org/v4/matches");
  url.searchParams.set("dateFrom", dateFrom);
  url.searchParams.set("dateTo", dateTo);
  const result = await fetch(url, { headers: { "X-Auth-Token": token } });
  if (!result.ok) throw new Error(`football-data.org returned HTTP ${result.status}`);
  const payload = await result.json();
  return (payload.matches ?? []).map((m: any): MatchRecord => ({
    provider: "football-data.org",
    provider_fixture_id: String(m.id),
    competition: m.competition?.name ?? "Unknown competition",
    country: m.area?.name ?? null,
    home: m.homeTeam?.name ?? "Home team",
    away: m.awayTeam?.name ?? "Away team",
    kickoff_at: m.utcDate ?? null,
    status: toStatus(m.status),
    home_score: m.score?.fullTime?.home ?? null,
    away_score: m.score?.fullTime?.away ?? null,
    minute: m.minute ?? null,
  }));
}

async function openLigaDb(competition: string, season: string): Promise<MatchRecord[]> {
  // OpenLigaDB coverage varies by league and is community-maintained.
  const safeCode = /^[a-z0-9_-]{2,12}$/i.test(competition) ? competition : "bl1";
  const safeSeason = /^20\d{2}$/.test(season) ? season : String(new Date().getUTCFullYear());
  const url = `https://api.openligadb.de/getmatchdata/${encodeURIComponent(safeCode)}/${safeSeason}`;
  const result = await fetch(url, { headers: { "Accept": "application/json" } });
  if (!result.ok) throw new Error(`OpenLigaDB returned HTTP ${result.status}`);
  const payload = await result.json();
  return (Array.isArray(payload) ? payload : []).map((m: any): MatchRecord => {
    const finalResult = (m.matchResults ?? []).find((r: any) => r.resultTypeID === 2) ?? (m.matchResults ?? [])[0];
    return {
      provider: "OpenLigaDB",
      provider_fixture_id: String(m.matchID),
      competition: m.leagueName ?? safeCode,
      country: null,
      home: m.team1?.teamName ?? "Home team",
      away: m.team2?.teamName ?? "Away team",
      kickoff_at: m.matchDateTimeUTC ?? null,
      status: m.matchIsFinished ? "FINISHED" : "SCHEDULED",
      home_score: finalResult?.pointsTeam1 ?? null,
      away_score: finalResult?.pointsTeam2 ?? null,
      minute: null,
    };
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return response({ error: "Method not allowed" }, 405);
  try {
    const url = new URL(req.url);
    const provider = url.searchParams.get("provider") ?? "football-data";
    const today = new Date().toISOString().slice(0, 10);
    const dateFrom = url.searchParams.get("dateFrom") ?? today;
    const dateTo = url.searchParams.get("dateTo") ?? today;
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(dateFrom) || !/^20\d{2}-\d{2}-\d{2}$/.test(dateTo)) {
      return response({ error: "dateFrom and dateTo must use YYYY-MM-DD" }, 400);
    }
    if (dateTo < dateFrom) return response({ error: "dateTo must not be before dateFrom" }, 400);

    let matches: MatchRecord[];
    let coverageNote: string;
    if (provider === "football-data") {
      matches = await footballData(dateFrom, dateTo);
      coverageNote = "Coverage depends on the provider plan and competition permissions.";
    } else if (provider === "openligadb") {
      matches = await openLigaDb(url.searchParams.get("competition") ?? "bl1", url.searchParams.get("season") ?? today.slice(0, 4));
      coverageNote = "Community-maintained league coverage; completeness and live accuracy are not guaranteed.";
    } else {
      return response({ error: "Unsupported provider. Use football-data or openligadb." }, 400);
    }

    return response({
      provider,
      dateFrom,
      dateTo,
      count: matches.length,
      matches,
      coverageNote,
      broadcastAvailability: "Not included. Broadcast rights and free access must be verified separately.",
    });
  } catch (error) {
    return response({ error: error instanceof Error ? error.message : "Unexpected provider error" }, 502);
  }
});