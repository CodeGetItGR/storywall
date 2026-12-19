# KAN-345: Save my date theme in the event creation wizard

Owner request, 2026-12-19. Decided in popups the same day.

## Why

A new wedding or baptism starts on the plain look: no theme pictures, a plain banner, no place pictures. Its Save my date themes (Γάμος 001–005, Safari, Κύκνος, Πριγίπισσα on staging) can only be picked later, on the Theme page or in the feed editor. The owner wants an event with Save my date to start on a theme.

The plain look itself gets its own design work in KAN-346. It stays what every event without Save my date sees.

## Who gets it

A wedding or baptism (any event type whose catalogue has Save my date themes) on a plan whose modules include `save_my_date`, while Save my date shows on this environment (`showsSaveMyDate()`; production hides it until launch).

Every other event keeps today's Theme step unchanged: the wall presets, shown only when the plan has the `theme` module.

## The step

- Same place in the wizard (type → plan → details → **theme** → account → overview) and the same heading and line ("Choose a look" / "You can change it later.", «Επιλέξτε εμφάνιση» / «Μπορείτε να το αλλάξετε αργότερα.»).
- The cards are the event type's Save my date themes only, drawn the way the Theme page draws them: `useInvitationThemeCards` in `ThemePresetRadioGroup`, size large, previewing the typed title.
- The first theme, in the admins' order, is picked when the step opens. There is no "No theme" and no wall preset.
- No wall preset is sent with the create request (`themePresetId` stays empty).
- The pick is kept with the wizard's saved draft state, like the wall preset is today, so Back, reload and Back from checkout keep it.
- The step shows once the catalogue has loaded with at least one theme for the type. With none (an error or an empty list), the step is left out, as today when there are no presets.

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
  - If it fails again: a one-time notice on the feed, with a button to the Theme page (Settings → Theme). The notice goes away, and the entry is forgotten, when the host taps the button or dismisses it.

### Notice copy (approved 2026-12-19)

| | EN | EL |
|---|---|---|
| Text | The theme wasn't applied. | Το θέμα δεν εφαρμόστηκε. |
| Button | Pick theme | Επιλογή θέματος |

Dismissing uses the app's existing close label. No other copy changes.

## Out of scope

- The plain look's design (KAN-346).
- Save my date themes for other event types (none exist yet).
- Picking a theme on the classic one-page create form (`/events/new` without the wizard), if it is still reachable. The plan checks whether it is.

## Testing

- Unit tests:
  - which step the host gets (plan module, event type, environment flag, catalogue state);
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
