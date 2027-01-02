# KAN-345: Save my date theme in the event creation wizard

Owner request, 2026-12-19. Decided in popups the same day.

## Why

A new wedding or baptism starts on the plain look: no theme pictures, a plain banner, no place pictures. Its Save my date themes (Γάμος 001–005, Safari, Κύκνος, Πριγίπισσα on staging) can only be picked later, on the Theme page or in the feed editor. The owner wants an event with Save my date to start on a theme.

The plain look itself gets its own design work in KAN-346. It stays what every event without Save my date sees.

## Who gets it

A wedding or baptism (any event type whose catalogue has Save my date themes) on a plan whose modules include `save_my_date`, on production too. (Changed 2026-12-23: the step first followed `showsSaveMyDate()`, which since #534 hides only the standalone product.)

Every other event keeps today's Theme step unchanged: the wall presets, shown only when the plan has the `theme` module.

## The step

- Same place in the wizard (type → plan → details → **theme** → account → overview) and the same heading and line ("Choose a look" / "You can change it later.", «Επιλέξτε εμφάνιση» / «Μπορείτε να το αλλάξετε αργότερα.»).
- The cards are the event type's Save my date themes only, drawn the way the Theme page draws them: `useInvitationThemeCards` in `ThemePresetRadioGroup`, size large, previewing the typed title.
- The first theme, in the admins' order, is picked when the step opens. There is no "No theme" and no wall preset.
- No wall preset is sent with the create request (`themePresetId` stays empty).
- The pick is kept with the wizard's saved draft state, like the wall preset is today, so Back, reload and Back from checkout keep it.
- The step shows once the catalogue has loaded with at least one theme for the type. With none (an error or an empty list), the step is left out, as today when there are no presets.

## Invitation preview

Added 2026-12-19 at the owner's request, so the host sees how the invitation will look before picking.

- Each theme card gets a small **Preview** button under it. It opens the invitation full screen (the app's full-size modal), scrollable, with the theme's name at the top, the wizard's Close button, and a **Pick theme** button at the bottom. Pick theme selects that card and closes the preview. Close leaves the current pick as it was.
- The invitation is the feed invitation the event will get: the theme's feed version, or without one what a theme switch builds. It is drawn by the same code as the admin's sample feed (KAN-280, `lib/themeFeed.ts`), with nothing editable.
- Content: the host's own title, date and place from the Details step. Where they typed nothing (or the plan asks for no details), the sample couple or child, the sample date and the sample place stand in. The feed reads its schedule and places from the event's sessions, so the sample event gets two: the ceremony (the wizard's own first-session title, Ceremony / Τελετή, at the host's place and time) and a reception (the existing label Reception / Δεξίωση, at the samples' Κτήμα, Ρόδος, three hours later). Places then shows both place pictures. Everything else is the theme's sample content.
- The preview draws as a guest sees it (the signed-out event context), so no host tools show.
- It uses the theme's public answer (`GET /api/invitation-themes/{slug}`), which the cards already load. Until it loads, the preview shows the app's loading state; if it fails, the preview says it failed, using the existing error copy, and Pick theme still works.

### Preview copy (approved 2026-12-19)

Only existing labels, and wording approved today:

| Where | EN | EL |
|---|---|---|
| Button under each card | Preview | Προεπισκόπηση |
| Its screen-reader label | Preview {theme name} | Προεπισκόπηση {theme name} |
| Preview title | the theme's name | the theme's name |
| Close | Close | Κλείσιμο |
| Bottom button | Pick theme | Επιλογή θέματος |
| When the theme cannot load (the admin preview's wording, approved for here 2026-12-19) | This theme can't be shown. | Αυτό το θέμα δεν μπορεί να εμφανιστεί. |

## Saving the theme

The theme lives in the feed layout, not on the event. Unpaid drafts may already save a themed layout when the plan includes Save my date: the backend's `requireAvailableForSetup` checks the plan, not payment. So this is frontend only.

In the submit flow, after the draft exists (and after any title, duration or date update), and before the gift and checkout steps:

1. Read the draft's feed layout fresh: 404 means none yet, revision 0.
2. If it is already on the picked theme, do nothing (Back from checkout without a change).
3. Otherwise build the layout as a theme switch would. Start from the layout a new event of this type and plan starts with (its starter sections, KAN-295/#515), then apply `planFeedThemeSwitch` with the picked theme's preview, images and feed version. Save it with `themeSlug`. A stale revision is read again and retried once, as `useFeedThemeSwitch` does.

The plan-and-save steps are shared with `useFeedThemeSwitch` rather than copied: one function both call.

## When the save fails

- **The theme was withdrawn** (`THEME_PRESET_NOT_SELECTABLE`): back to the Theme step with a fresh list and the error shown, as wall presets do today.
- **Any other failure:** checkout goes ahead, so payment is never blocked. This browser remembers the event id and the theme slug (localStorage, one entry per event).
- **After payment** the host lands on the event's feed (checkout success → feed). On the host's first feed visit with a remembered entry, once the layout has loaded:
  - Layout already on that theme: forget the entry.
  - Otherwise try the switch once, quietly (the same shared function). On success, forget the entry. Nothing is shown.
  - If it fails again: a one-time notice on the feed, with a button that opens the feed's own Theme panel in edit mode. (Changed 2026-12-22 from Settings → Theme: weddings have no theme module, so that page sends their host to the Overview.) The notice goes away, and the entry is forgotten, when the host taps the button or dismisses it.

### Notice copy (approved 2026-12-19)

| | EN | EL |
|---|---|---|
| Text | The theme wasn't applied. | Το θέμα δεν εφαρμόστηκε. |
| Button | Pick theme | Επιλογή θέματος |

Dismissing uses the app's existing close label. No other copy changes.

## Out of scope

- The plain look's design (KAN-346).
- Save my date themes for other event types (none exist yet).
- The old one-page create form (`/events/new`) is still live and shares the wizard's controller. It keeps today's Theme step: everything here applies to the wizard only (`isWizard`).

## Testing

- Unit tests:
  - which step the host gets (plan module, event type, the production environment, catalogue state);
  - the default pick;
  - the shared plan-and-save function: first save, an already-themed layout, a stale revision retried once, failure;
  - the remembered entry: set, read, forget.
- Component tests:
  - the Theme step with Save my date cards, the first one picked;
  - the submit order (draft, then theme save, then checkout);
  - a failed save still reaching checkout and remembering the theme;
  - a withdrawn theme going back to the step;
  - the feed retry: success shows nothing; failure shows the notice once, and its button links to the Theme page.
- Stories: the Theme step with Save my date themes (phone and desktop), and the notice.
- Signed-in check on staging: create a wedding with Save my date through the wizard, pay with a test card, and land on a feed on the picked theme with its place pictures.
