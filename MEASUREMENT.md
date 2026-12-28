# MindWeave measurement plan

## Google Analytics 4

GA4 measurement ID `G-JPL2X4S8LJ` (property 570651884), consent-only with no popup: GA loads only after the visitor grants analytics consent via the privacy-settings link. Events never carry prompt text, email addresses or other PII; `analytics.js` drops forbidden keys and email-like values.

Tracked events:

- `page_view`: automatic GA4 page view.
- `select_content`: navigation to the store.
- `view_item`: product cards that expose a product ID.
- `add_to_cart`: fired only after an item is actually added to the cart (home/store/product); a click on an item already in the cart does not count. `remove_from_cart` only when the item was present.
- `begin_checkout`: PayPal only after the order is created on the server; Gumroad on the external-checkout click (`checkout_provider` distinguishes them).
- `generate_prompt`: only after a server generation succeeds (homepage generator and Prompt Lab), never on click, empty input, failure or local fallback. `prompt_workbench_run`: Prompt Lab server-success run, with fixed select values only (task/format/model), no prompt text.
- `copy_prompt`, `save_prompt`: after clipboard/download success.
- `search`: non-empty global searches.
- `lead_attempt`: consented email form attempt (not a conversion).
- `generate_lead`, `qualify_lead`, `newsletter_signup`: only after the server stores the consented signup (`subscribe_to_newsletter` / `/api/subscribe` success), never on submit. `qualify_lead` is the key event; do not also mark `generate_lead`/`newsletter_signup` as key events or one signup double-counts.
- Key events to mark in GA4 Admin: `qualify_lead`, `generate_prompt`, `add_to_cart`, `begin_checkout` (and `purchase` when live payments exist).
- `sign_up`, `login`: account form submissions.
- `creator_application_submit`: creator application submissions.

The first useful comparison window is 30 days after deployment. Historical reports still require read access to the GA4 property.

## Supabase

Run the aggregate-only queries in `reports/activity-queries.sql` from the Supabase SQL Editor. They cover accounts, confirmation rate, newsletter growth, creator applications, and AI worker health without exporting email addresses.

Supabase access is intentionally protected by RLS. Do not add a public read policy for subscriber or profile tables, and never place a service-role key in browser code.

## Phase 2 inputs

Use the resulting funnel to prioritize the store work: product discovery, product detail quality, Prompt Lab-to-product conversion, account activation, and checkout completion. Do not introduce personalized recommendations until enough event data exists to evaluate them.
