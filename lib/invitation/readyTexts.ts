import type { Draft } from 'immer';

import type { InvitationDocument } from '@/lib/invitation/document';

// The ready-made texts a host picks for the invitation text section (KAN-341; guestwall-be
// InvitationCatalogueController). The wording only: the admin's label stays in the admin screen.
export type InvitationReadyText = { id: string; body: string };

// What a ready-made text is for (KAN-344; guestwall-be InvitationTextKind).
export type ReadyTextKind = 'INVITATION' | 'PHOTO_PROMPT';

// The languages the texts are written in. The feed editor writes in the app's language.
export type ReadyTextLanguage = 'el' | 'en';

export function readyTextLanguage(locale: string): ReadyTextLanguage {
    return locale === 'en' ? 'en' : 'el';
}

// Puts a ready-made text in an invitation text section, in place of what it held.
export function setInvitationText(sectionId: string, body: string) {
    return (draft: Draft<InvitationDocument>) => {
        const section = draft.sections.find((item) => item.id === sectionId);
        if (section?.type === 'invitation') section.data.text = body;
    };
}
