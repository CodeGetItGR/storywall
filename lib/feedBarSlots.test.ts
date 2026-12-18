import { describe, expect, it, vi } from 'vitest';

import { feedBarSlots, invitationBarMiddle } from './feedBarSlots';

describe('feedBarSlots', () => {
    it('puts the next step left of the middle and ☰ right of it (KAN-344)', () => {
        expect(feedBarSlots({ hasStep: true, middle: { kind: 'compose' }, canCompose: true })).toEqual(['home', 'step', 'middle', 'menu', 'account']);
    });

    it('keeps an empty spot for a missing next step, so the middle button holds the centre (owner, 2026-12-18)', () => {
        expect(feedBarSlots({ hasStep: false, middle: { kind: 'compose' }, canCompose: true })).toEqual(['home', 'spacer', 'middle', 'menu', 'account']);
    });

    it('leaves out the + for a viewer who cannot post', () => {
        expect(feedBarSlots({ hasStep: true, middle: { kind: 'compose' }, canCompose: false })).toEqual(['home', 'step', 'menu', 'account']);
    });

    it('keeps the pencil and the Social Feed button whether or not the viewer can post', () => {
        const run = vi.fn();
        expect(feedBarSlots({ hasStep: true, middle: { kind: 'edit', run }, canCompose: false })).toEqual(['home', 'step', 'middle', 'menu', 'account']);
        expect(feedBarSlots({ hasStep: false, middle: { kind: 'socialFeed', run }, canCompose: false })).toEqual(['home', 'spacer', 'middle', 'menu', 'account']);
        expect(feedBarSlots({ hasStep: false, middle: { kind: 'edit', run }, canCompose: true })).toEqual(['home', 'spacer', 'middle', 'menu', 'account']);
    });

    it('draws Home, ☰ and the account when nothing else is left', () => {
        expect(feedBarSlots({ hasStep: false, middle: null, canCompose: true })).toEqual(['home', 'menu', 'account']);
        expect(feedBarSlots({ hasStep: false, middle: { kind: 'compose' }, canCompose: false })).toEqual(['home', 'menu', 'account']);
    });

    it('keeps no empty spot without a middle button', () => {
        expect(feedBarSlots({ hasStep: true, middle: null, canCompose: true })).toEqual(['home', 'step', 'menu', 'account']);
    });
});

describe('invitationBarMiddle', () => {
    const edit = vi.fn();
    const socialFeed = vi.fn();

    it('gives a host who can edit the pencil', () => {
        expect(invitationBarMiddle({ canEdit: true, edit, socialFeed })).toEqual({ kind: 'edit', run: edit });
    });

    it('gives everyone else the Social Feed button when the event has Social Feed', () => {
        expect(invitationBarMiddle({ canEdit: false, edit, socialFeed })).toEqual({ kind: 'socialFeed', run: socialFeed });
    });

    it('gives no middle button on an invitation-only event', () => {
        expect(invitationBarMiddle({ canEdit: false, edit, socialFeed: null })).toBeNull();
    });
});
