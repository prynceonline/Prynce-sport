# Match data sources

## OpenLigaDB — public football competition directory and fixtures

- Competition discovery: `GET https://api.openligadb.de/getavailableleagues/{season}`.
- Fixture feed: `GET https://api.openligadb.de/getmatchdata/{leagueShortcut}/{leagueSeason}`.
- Authentication: no API key is required for these public endpoints.
- Current implementation: the frontend discovers competition entries for the current calendar-year season, lets the visitor choose a competition, and loads that competition's season fixtures. It caches the league directory and each selected competition's fixture response in session storage for five minutes.
- Data fields used: competition name/shortcut, season, scheduled UTC kickoff, teams, match completion flag and reported match results.
- The integration currently displays fixtures/results for the next and previous seven days. It does not infer a LIVE state from an unfinished match.
- Coverage: OpenLigaDB is a community-maintained football data source with many leagues and seasons. Coverage is not universal and does not guarantee the English Premier League, UEFA Champions League, Ghana Premier League or every global league. The app only offers competitions actually returned by the provider directory.
- Licence: OpenLigaDB publishes its data under ODbL 1.0. Preserve attribution and review the licence before redistributing derived databases.
- Usage limits: the official API documentation states a limit of 60 requests per minute per IP and asks consumers to poll sparingly. The frontend caches responses for five minutes; production should add server-side caching and use the provider's last-change endpoint before polling full fixture data repeatedly.
- This data feed provides sports data only. It does not grant any broadcast, video or streaming rights.

Official API documentation: https://api.openligadb.de/
Official project examples: https://github.com/OpenLigaDB/OpenLigaDB-Samples
League directory endpoint: https://api.openligadb.de/getavailableleagues/2026
Fixture endpoint example: https://api.openligadb.de/getmatchdata/bl1/2026

## Planned provider expansion

Evaluate a separate licensed or open-data provider for leagues and sports not present in OpenLigaDB. Before adding one, document permitted use and attribution, competition coverage, freshness, rate limits, CORS/server-side requirements, pricing and data redistribution terms. Keep provider credentials on a server-side function; never put private API keys in frontend JavaScript.

Ghana Premier League, comprehensive English Premier League and UEFA competitions, basketball and tennis feeds are not confirmed by this integration. Broadcast availability remains a separate rights-verification workflow.
