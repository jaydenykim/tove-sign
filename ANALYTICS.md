# Optional website measurement (review)

Purpose: measure visitor actions on the existing website, distinguish project and standard estimate entry, and learn where high-intent visitors abandon the contact path. Do not interpret CTA taps or draft generation as actual contacts, qualified leads, quotes, booked work or revenue.

## Release prerequisites

- **Verified Dec 30:** dedicated Tove Sign web stream created; its public measurement ID is in `analytics.js`. An empty or invalid ID fails closed. The script refuses to run on noncanonical hosts.
- **Verified Dec 30:** stream enhanced measurement off; email and 17 specified URL query-parameter redactions active; Google signals and user-provided data collection off; ads personalization allowed in 0 of 307 regions. Use the dedicated property configured with Pacific time and USD. Owner confirmed on Dec 30 that inquiry details are used only for responding, pricing and requested signage services, are not shared with service providers or other parties or sold, and are not retained after the purpose is complete. The full privacy policy reflects that confirmation and separately describes independent communications providers and optional traffic analytics.
- **Verified Dec 30:** five event-scoped custom dimensions registered: `inquiry_action`, `estimate_entry`, `landing_context`, `viewport`, and `reported_channel`. The latter is a limited referrer/campaign hint, not verified attribution or a self-reported answer. Standard page and acquisition reporting remain separate. Keep CTA interactions and actual inquiries, quotes and booked jobs separate.
- Review the analytics choice interface at desktop and mobile widths, including with the sticky contact navigation. Verify keyboard navigation and preference withdrawal. Test the actual tag in a no-send approved environment, confirm Realtime event receipt and no unintended URL or personal data, then seek specific publication approval.
- Confirm that estimated traffic and reporting changes reflect consent opt-in and data collection limits. Never infer lead identity or precise rank from analytics.

## Design

All 22 sitemap pages load the same consent-gated script. No Google tag loads before explicit grant. Analytics storage and ad settings default denied, with ads remaining denied after analytics opt-in. Decline leaves all contact paths available. Global Privacy Control overrides stored grant. A visitor can reopen the settings and withdraw; the script disables measurement, expires GA cookies and reloads when necessary.

The existing local inquiry diagnostic remains available. The Google tag uses a dedicated layer with the five allowlisted attributes and a canonical URL. Only the recognized safe page and referral metadata are forwarded. No inquiry fields, draft content, message destination, project names, URL queries, or hashes are copied into events. A prepared draft is not a sent inquiry. Enhanced measurement must be disabled in the property to prevent unwanted collection from link clicks and forms.

## Verification

`node tests/analytics-unit.cjs`: mocked DOM, Google tag queue and storage. Covers opt-in, decline, GPC, withdrawal, blocked preview/unconfigured hosts, canonical URLs, project vs standard estimate source, allowlisted CTA actions and no customer fields, and all 22 route inclusions.

`node tests/analytics.cjs`: browser-only mocked-tag integration test (requires Playwright and an available Chromium executable). No actual external requests or messages. Run with `CHROMIUM_PATH=/path/to/chromium` if needed. Not yet verified with a rendered browser or native iPhone SMS. The property and web stream exist; the production site is not tagged by this branch. No real Google Analytics receipt verified.

Rollback: revert this review commit, restoring the previous pricing.js and route script references, without changing PR #7's market-page content.
