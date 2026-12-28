# Match data sources

## OpenLigaDB — first public feed

- Coverage currently integrated: German Bundesliga 1 (league shortcut `bl1`) only.
- API: https://api.openligadb.de/getmatchdata/bl1/{season}
- Authentication: no API key is required for public endpoints.
- Data: fixture date/time, teams, match completion flag and reported match results.
- Licence: OpenLigaDB publishes its data under ODbL 1.0; preserve attribution and review the licence before redistributing derived databases.
- Rate limit: the API documentation states 60 requests per minute per IP and asks consumers to poll sparingly. PRYNCE SPORT caches the season response in session storage for five minutes to avoid repeated page-load requests.
- Important limitation: this source does not establish authorised video/broadcast access and this integration does not claim reliable in-play live-score updates. A match not marked finished is shown as "Scheduled / result pending", not automatically as LIVE.

Official documentation: https://api.openligadb.de/
Project sample documentation: https://github.com/OpenLigaDB/OpenLigaDB-Samples

## Planned expansion

Add other leagues and sports only after checking each provider's coverage, terms, attribution, rate limits, CORS/server-side requirements and freshness. Keep provider credentials on a server-side function; never put private API keys in frontend JavaScript. Ghana Premier League, English Premier League, UEFA competitions and other global competitions are not yet connected by this first feed.
