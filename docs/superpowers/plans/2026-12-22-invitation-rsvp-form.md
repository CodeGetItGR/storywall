# RSVP form on the invitation: plan

Spec: [2026-12-22-invitation-rsvp-form-design.md](../specs/2026-12-22-invitation-rsvp-form-design.md). Each step: failing test, code, green.

1. **Form.** `lib/invitation/rsvp.ts`: `readRsvpForm(form, sessionIds, { contact })`. `RsvpForm`: `contact`, `initial` (answer, counts, note, session answers), `locked` (button off, note under it), `cancel`. `RsvpSessionRows`: starting answers. The standalone invitation's pop-up passes none of them and doesn't change.
2. **What to show.** `lib/invitationRsvp.ts`: `invitationRsvpView({ available, role, replied, closed })` → `none | form | locked | answer | closed`, the member's session choices, and the answer's shape. Pure, table-tested.
3. **Signed in.** `lib/rsvpSessionAnswers.ts`: the rule for expected races, shared with `useRsvpSessionQuestions`. `hooks/useMemberInvitationRsvp.ts`: view, starting values, `send` (create or update, then session answers), change and cancel. Stays on the form until everything is saved.
4. **Signed out.** `lib/publicRsvpAnswer.ts`: read and write the answer in this browser. `usePublicFeedRsvp`: with Save my date gives the view and the answer; without it, today's strip and sheet.
5. **Drawing.** `components/feed/rsvp/`: `InvitationRsvp` (title, reply-by date, content), `InvitationRsvpAnswer`, `MemberInvitationRsvp`, `HostInvitationRsvp`, `LazyInvitationRsvp` and `invitationRsvp.css`. Loaded only where drawn, so the plain feed keeps its size.
6. **Mounting.** `FeedPageContent` (page and preview), `FeedEditTop` (room for the tools, admin's theme feed), `PublicFeedContent`. `useRsvpPromptVisible` keeps its meaning for the phone bar.
7. **Prefetch.** The feed's `page.tsx` seeds the guest's reply and session answers on a full page load.
8. **Stories.** Every row of the spec's table, on a light and a dark staging theme and on no theme; update `PublicFeedPage` and `FeedEditTop`.
9. **Checks.** vitest, `tsc`, `eslint`, stories; then the local stack at 390 and 1280.
