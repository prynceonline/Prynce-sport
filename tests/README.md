# Test plan

## Match discovery
- Validate date filters and reject invalid ranges.
- Confirm provider errors return a clear error and do not fabricate fixtures.
- Check provider fixture IDs remain stable and deduplication works.
- Verify null scores remain null for unplayed matches.
- Confirm status mapping for scheduled, live, paused, finished, postponed and cancelled fixtures.
- Confirm the UI distinguishes live data from cached or unavailable data.

## Broadcast safety
- Reject non-HTTPS broadcast URLs.
- Do not expose a source unless rights_verified and active are true.
- Check territory restrictions before displaying a watch option.
- Verify expired/revoked sources disappear from the public catalogue.

## Mobile
- Test at 360px viewport width.
- Check filters, keyboard navigation, readable contrast and reduced-data behaviour.
- Test provider outages, slow networks and empty match days.