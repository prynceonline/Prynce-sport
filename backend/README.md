# Backend

The backend will supply normalised fixtures, live status, scores, competition metadata and authorised broadcast-source records.

Before integrating a provider, document:
- permitted use and attribution requirements;
- leagues, countries and sports covered;
- refresh limits, rate limits and pricing;
- whether live scores are actually supported;
- data freshness and failure behaviour.

Never store or proxy a stream unless the project has permission to do so. Do not expose provider secrets in frontend code.