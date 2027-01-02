# Finished look: plan

Spec: [2026-12-22-finished-look-design.md](../specs/2026-12-22-finished-look-design.md). Each step is test first, then its own commit.

1. **Schema.** `lib/invitation/sections.ts`: `feedCover.data.titleStyle`, partner `frame`. Same in the backend's JSON schema, with a validator test. `sectionHints.ts` + messages: account holder hint.
2. **Renderer.** `lib/invitation/render.ts`: `themeLook`, `autoSlots`, `slotText`, `guestInvitationText` on the context. New `lib/feedThemeLook.ts`: `isReadyInvitation`, `resolveAutoSlots` (drawn order to slots), `slotTextColors`. Without `themeLook` every output is unchanged.
3. **Theme switch.** `lib/feedThemes.ts`: real backgrounds, kin, tool blocks' backgrounds; `lib/feedThemeFrame.ts`: cover pictures and title style, partners' frames. Stored colours are the host's own only while the colour controls are on.
4. **Starting sections.** `lib/feedStarterSections.ts`: the new order with RSVP inside it, dress code without colours; `lib/feedLayout.ts` `defaultFeedLayout` lets the start place RSVP.
5. **The feed's view.** `hooks/useFeedTop.ts`: builds the theme look context, `pageCtx` for Social Feed, hints for the host, the guest text. `lib/invitation/gallery.ts` and `InvitationTextSection.tsx`: the guest text counts as content.
6. **Drawing.** `FeedLook`, `FeedLookTop`, `FeedBlockShell`, `BannerTitle`, `FeedCoverFrame`, `CoupleProfilesSection`, `FeedModuleCard`, `FeedModuleBlock`, `feedLayout.css`. Stories: a dark, a light and a framed theme, host and guest, and an older event.
7. **Compare.** Real themes from staging next to the original, 390 and 1280 px, host and guest. Older event: same pictures before and after.
8. **Checks.** Full `vitest`, `tsc`, `eslint`, stories; backend `*Invitation*` tests.
