# Database

Proposed Supabase/Postgres entities (to be designed and migrated after provider selection):

- `sports`, `countries`, `competitions`, `seasons`
- `teams`, `fixtures`, `fixture_events`, `standings`
- `broadcast_sources`, `source_checks`
- `user_favourites`, `notification_preferences`

Broadcast records should include source owner, official URL, permitted territories, access type, verification state, last-checked time and evidence/notes. Treat unknown rights or territory as unavailable until verified.