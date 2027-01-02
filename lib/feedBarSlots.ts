import type { Ref } from 'react';

import type { FeedBarMiddle } from '@/lib/feedBar';

// KAN-344: the phone bar's buttons, left to right. With a middle button, a missing next step keeps an empty spot of a
// button's width, so both sides hold two and the middle button stays at the bar's centre (owner, 2026-12-18). With no
// middle button, a slot with nothing in it is left out and the rest spread evenly.
export type FeedBarSlot = 'home' | 'step' | 'spacer' | 'middle' | 'menu' | 'account';

type SlotInput = { hasStep: boolean; middle: FeedBarMiddle; canCompose: boolean };

export function feedBarSlots({ hasStep, middle, canCompose }: SlotInput): FeedBarSlot[] {
    const drawsMiddle = middle !== null && (middle.kind !== 'compose' || canCompose);
    const left = hasStep ? (['step'] as const) : drawsMiddle ? (['spacer'] as const) : [];
    return ['home', ...left, ...(drawsMiddle ? (['middle'] as const) : []), 'menu', 'account'];
}

type InvitationMiddleInput = { canEdit: boolean; edit: () => void; editRef?: Ref<HTMLButtonElement>; socialFeed: (() => void) | null };

// The Invitation view's middle button: the Edit pencil for a host who can edit; for everyone else the way to Social Feed,
// or nothing on an invitation-only event (socialFeed null).
export function invitationBarMiddle({ canEdit, edit, editRef, socialFeed }: InvitationMiddleInput): FeedBarMiddle {
    if (canEdit) return { kind: 'edit', run: edit, buttonRef: editRef };
    return socialFeed ? { kind: 'socialFeed', run: socialFeed } : null;
}
