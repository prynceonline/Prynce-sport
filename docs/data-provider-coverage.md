# Match-data providers and coverage

## OpenLigaDB

- Public API, currently available without registration or API key.
- Covers the German Bundesliga and a number of other configured leagues; it is not a complete worldwide fixture database.
- Data is community-maintained and may contain delays, gaps or errors.
- The provider asks clients to cache centrally, use the last-change endpoint where practical, and limit live polling to one request every 30–60 seconds per league.
- API service currently documents a limit of 60 requests per minute per IP.
- Data is licensed under ODbL 1.0; review attribution and share-alike obligations before distributing derived databases.

## football-data.org

- Offers competition, team, fixture, result and standings endpoints.
- Registered free-plan clients are documented at 10 requests per minute; available competitions and detail depend on the plan.
- Unauthenticated access is limited to area and competition lists (100 requests per 24 hours).
- Store the API token only as a server-side Supabase secret named `FOOTBALL_DATA_TOKEN`; never place it in browser JavaScript.
- This provider is not evidence of global coverage or broadcast rights.

## Global coverage strategy

No single free provider has been verified as covering every country, league, division and live score. Build a provider registry and add sources only after checking coverage, permitted use, rate limits, attribution and freshness. Combine official league/federation feeds and multiple licensed/open providers where their terms allow.

## Important separation

Fixture/score data and video rights are different datasets. A match being listed in PRYNCE SPORT does not mean a free stream exists. A watch link is displayed only after the broadcaster, event, territory and free-access terms are verified.