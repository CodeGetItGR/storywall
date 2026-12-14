# KAN-331: TikTok pixel and Events API

Date: 2026-12-14. Ticket: [KAN-331](https://storywall.atlassian.net/browse/KAN-331).

## Goal

Measure which TikTok ads bring hosts who sign up and pay, the way the Meta Pixel and Google tag already do. The browser pixel sends four events. guestwall-be also sends Purchase through the TikTok Events API, so a payment still counts when the buyer never comes back to the success page. TikTok counts the two copies of a purchase once, because both carry the order id as `event_id`.

Pixel: "TikTok Storywall Pixel", id `DCCLUNRC77U4IHGH0P1G`.

## Decisions (owner, 2026-12-12 to 2026-12-14)

- Scope: browser pixel plus Events API.
- Browser events: page view, Purchase, CompleteRegistration, InitiateCheckout.
- Server events: Purchase only.
- Match data kept for the server Purchase: TikTok's `_ttp` cookie, the `ttclid`, IP, user agent, plus hashed email and user id. Kept only with ads consent, deleted once sent.
- The pixel also loads on the sign-up and checkout screens, with no page views there, to send CompleteRegistration and InitiateCheckout. Today ad tags run only on the public pages and the checkout success page.
- Cookie banner ads line names TikTok (wording below). Everyone is asked again: `CONSENT_VERSION` 4 → 5.

## Part 1: browser (storywall)

### Pixel

New `lib/tiktokPixel.ts`, `hooks/useTikTokPixel.ts`, `components/consent/TikTokPixel.tsx`, with the same shape as `lib/metaPixel.ts`, `hooks/useMetaPixel.ts` and `components/consent/MetaPixel.tsx`.

- `TIKTOK_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || null`. Set on the Vercel production deployment only, so local and preview builds send nothing. Added empty to `.env.example`.
- `ensureTikTokPixel()` builds the `ttq` queue from TikTok's snippet, minus the script tag, which `next/script` adds (`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=<id>&lib=ttq`). `ttq.load(id)` is called once per id. The snippet's automatic `ttq.page()` is left out: page views are sent by hand.
- `lib/security/securityHeaders.mjs` allows `analytics.tiktok.com` (script, connect, img) only when `NEXT_PUBLIC_TIKTOK_PIXEL_ID` is set, like the Meta Pixel entries.

### Consent

- The pixel runs only when the id is set and `consent.ads === true`. On the first grant: `ensureTikTokPixel()`, `ttq.grantConsent()`, `ttq.load(id)`. A later change of mind calls `ttq.grantConsent()` or `ttq.revokeConsent()`. Once loaded, the script stays until the next full page load, as with Meta.
- `AD_COOKIE_PREFIXES` in `lib/consent.ts` adds `_ttp` and `sw_ttclid`, so turning ads off deletes them.
- `CONSENT_VERSION` goes from 4 to 5.
- Banner copy (approved 2026-12-12):
  - `en` ads line, old: "Lets Google Ads and Meta measure which ads bring people to StoryWall." New: "Lets Google Ads, Meta and TikTok measure which ads bring people to StoryWall."
  - `el` ads line, old: "Επιτρέπει στο Google Ads και στη Meta να μετρούν ποιες διαφημίσεις φέρνουν επισκέπτες στο StoryWall." New: "Επιτρέπει στο Google Ads, στη Meta και στο TikTok να μετρούν ποιες διαφημίσεις φέρνουν επισκέπτες στο StoryWall."

### Click id

`lib/tiktokClickId.ts`, built the same way as `lib/campaignAttribution.ts`:

- On arrival, a `ttclid` URL param is kept in module memory.
- With ads consent it is written to the `sw_ttclid` cookie (30 days, `SameSite=Lax`, `Secure` on https). A newer click replaces it.
- `checkoutAdTracking()` returns `{ adTracking: { ttp, ttclid } }` only while `readConsent()?.ads === true`, reading `_ttp` and `sw_ttclid`, with either value possibly null. Without consent, or with both values missing, it returns `{}`.

### Matching

When signed in, `ttq.identify({ email, external_id })` is called before any event, with both values SHA-256 hashed in the browser (`crypto.subtle`). The email is trimmed and lowercased before hashing. The hook waits while the user is still loading (`email === undefined`), like `useMetaPixel`.

### Events

| Event | Where | Payload |
|---|---|---|
| Page view (`ttq.page()`) | Once per path, on the pages that mount `CookieConsent` and on the checkout success page | none |
| `Purchase` | Checkout success page, once per order | `value` = amount / 100, `currency` (default EUR), `contents: [{ content_id: order kind, content_type: 'product', content_name: order kind }]`, `event_id` = order id. An order with no amount is sent without value. |
| `InitiateCheckout` | After any checkout request succeeds (activation, upgrade, storage, extension, add-on), before the redirect to the payment page | From `CheckoutResponseDto`: `value` = `breakdown.totalMinor` / 100, `currency` = `breakdown.currency`, `content_id`/`content_name` = `breakdown.kind`, `event_id` = `orderId`. TikTok deduplicates per event name, so sharing the order id with Purchase is fine. |
| `CompleteRegistration` | After `authClient.register` succeeds, and after `authClient.oauth` returns `newAccount: true` | `event_id` = user id |

- `CookieConsent` and `CheckoutConversionTags` mount `<TikTokPixel />` next to `<MetaPixel />`.
- The sign-up and checkout screens mount `<TikTokPixel pageViews={false} />` so the script is ready before the event fires. The plan finds the exact components.
- `trackTikTokInitiateCheckout` and `trackTikTokCompleteRegistration` are no-ops when `window.ttq` is missing, i.e. no consent or no id.
- Every checkout POST body spreads `...checkoutAdTracking()` next to `...checkoutAttribution()`. That includes storage, extension and add-on, which don't send attribution today.

## Part 2: server (guestwall-be)

### Config

`TikTokProperties` (`tiktok.pixel-id`, `tiktok.events-access-token`, `tiktok.events-url` defaulting to `https://business-api.tiktok.com/open_api/v1.3/event/track/`). Env vars `TIKTOK_PIXEL_ID` and `TIKTOK_EVENTS_ACCESS_TOKEN` are set on Railway Prod only, by the owner. When either is blank, the feature is off: nothing is stored and nothing is sent.

### Checkout input

- New `AdTrackingDto(String ttp, String ttclid)`, each value capped at 255 characters. An over-long value or a value with control characters is dropped, never a 400: a tracking value must never block a payment.
- Optional `adTracking` added to every checkout request DTO: activation (`ActivationCheckoutRequestDto`), upgrade, storage, extension, add-on.
- When the feature is on and `adTracking` is present, `CheckoutService` saves an `OrderAdMatch` in the same transaction as the order. It holds the ttp, the ttclid, the client IP from `ClientAddressResolver` and the `User-Agent` header (capped at 512 characters).

### Storage

Flyway migration: table `order_ad_match`.

| column | type |
|---|---|
| `order_id` | uuid, PK, FK → `event_order(id)` on delete cascade |
| `ttp` | varchar(255) null |
| `ttclid` | varchar(255) null |
| `ip` | varchar(64) null |
| `user_agent` | varchar(512) null |
| `created_at` | timestamptz not null |

### Sending

- `TikTokPurchaseListener` runs on `OrderPaidEvent` (`@TransactionalEventListener(AFTER_COMMIT)`, `@Async`). It loads the order and its `OrderAdMatch`. With no row, it does nothing: no consent, or the feature is off.
- `TikTokEventsClient` posts with header `Access-Token`:
  - `event_source: "web"`, `event_source_id`: pixel id
  - `data[0]`: `event: "Purchase"`, `event_id`: order id, `event_time`: paid-at epoch seconds, `properties` (`value`, `currency`, `contents` as in the browser event), `page.url`: `<site>/events/<eventId>/checkout/success`, `user`: `email` (SHA-256 of the buyer's trimmed, lowercased email), `external_id` (SHA-256 of the buyer's user id), `ip`, `user_agent`, `ttp`, `ttclid`, with null fields left out
- 5 s timeout and one retry on a network error or 5xx. Any failure logs a warning and the event is dropped. Payment settlement is never affected.
- The row is deleted after the attempt, whether it succeeded or failed.
- Free orders settled by an admin publish no `OrderPaidEvent`, so they are never sent. Refunds and disputes are not sent.

### Cleanup

A scheduled job deletes `order_ad_match` rows older than 7 days. These belong to orders that were never paid. It is added to the existing scheduled cleanup jobs.

### New-account flag

`AuthSessionDto` gains `boolean newAccount`: true only on the register response, and on an OAuth response whose request created the account. Session and refresh responses always return false. The frontend type adds `newAccount?: boolean`.

## Error handling

- No consent, no pixel id, or an ad blocker: every browser call is a no-op and nothing breaks.
- A bad `adTracking` value: dropped, checkout continues.
- TikTok API down: warning logged, event lost, payment fine.

## Testing

- Frontend (vitest): consent gating and grant/revoke, one page view per path and none with `pageViews={false}`, Purchase sent once per order with `event_id`, InitiateCheckout after each checkout kind, CompleteRegistration for register and for OAuth only when `newAccount`, the `sw_ttclid` cookie written only with consent and cleared on revoke, `checkoutAdTracking()` empty without consent, email and id hashed before `identify`, CSP entries only when the id is set.
- Backend (JUnit): payload shape and hashing, nothing stored or sent when the feature is off or `adTracking` is missing, one send then delete, one retry then drop on 5xx, settlement unaffected by a client exception, over-long values dropped, the cleanup job, `newAccount` true or false per flow.
- Staging: no pixel id there, so check with TikTok's Test Events code on a local run, or temporarily on a preview. The plan covers it.

## Deploy

1. guestwall-be release first: migration plus code. Feature stays off until the env vars are set.
2. storywall release.
3. Owner sets `TIKTOK_PIXEL_ID` and `TIKTOK_EVENTS_ACCESS_TOKEN` on Railway Prod, and `NEXT_PUBLIC_TIKTOK_PIXEL_ID` on Vercel production, then redeploys both.
4. Check TikTok Events Manager for page views, and for a Purchase from both browser and server, deduplicated.

## Out of scope

- Server-side events other than Purchase.
- The privacy policy text. It probably needs to name TikTok as a recipient of ad data; the owner decides.
