# Live Safa Incident Dashboard

## Build
- Extend the existing isolated browser client for the exact `public.incidents` fields, priority-aware ordering, and INSERT/UPDATE live events.
- Replace mock incident content and the rural SVG with one interactive Mapbox view shared by Urban, Rural, and All Zones filters.
- Add priority filters, safe incident popups, a South Florida starting view, and live-row-driven analytics while preserving the warm cream UI and 70/30 layout.

## Validate
- Confirm initial loading, map markers, filters, incident details, and live updates against the existing table.
- Run type and build checks, inspect preview errors, and commit the finished changes.

## Technical details
- Do not create tables or write incident data; keep the external client read-only with only query and INSERT/UPDATE subscriptions.