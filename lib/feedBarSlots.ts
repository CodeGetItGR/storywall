import type { FeedBarMiddle } from '@/lib/feedBar';

// KAN-344: the phone bar's buttons, left to right. A slot with nothing in it is left out, so the rest spread evenly and
// the bar never shows a hole.
export type FeedBarSlot = 'home' | 'step' | 'middle' | 'menu' | 'account';

type SlotInput = { hasStep: boolean; middle: FeedBarMiddle; canCompose: boolean };

export function feedBarSlots({ hasStep, middle, canCompose }: SlotInput): FeedBarSlot[] {
    const drawsMiddle = middle !== null && (middle.kind !== 'compose' || canCompose);
    return ['home', ...(hasStep ? (['step'] as const) : []), ...(drawsMiddle ? (['middle'] as const) : []), 'menu', 'account'];
}

type InvitationMiddleInput = { canEdit: boolean; edit: () => void; socialFeed: (() => void) | null };

// The Invitation view's middle button: the Edit pencil for a host who can edit; for everyone else the way to Social Feed,
// or nothing on an invitation-only event (socialFeed null).
export function invitationBarMiddle({ canEdit, edit, socialFeed }: InvitationMiddleInput): FeedBarMiddle {
    if (canEdit) return { kind: 'edit', run: edit };
    return socialFeed ? { kind: 'socialFeed', run: socialFeed } : null;
}
