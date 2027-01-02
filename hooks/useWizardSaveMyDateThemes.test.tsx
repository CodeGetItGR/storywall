import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useWizardSaveMyDateThemes } from '@/hooks/useWizardSaveMyDateThemes';
import { invitationThemeChoice } from '@/lib/feedThemes';

const cards = vi.hoisted(() => ({
    current: { cards: [] as { slug: string; name: string }[], fontFaces: '', isLoading: false },
    calls: [] as unknown[][],
}));
vi.mock('@/hooks/useInvitationThemeCards', () => ({
    useInvitationThemeCards: (...args: unknown[]) => {
        cards.calls.push(args);
        return cards.current;
    },
}));

const two = [
    { slug: 'gamos-001', name: 'Γάμος 001', cardColor: null, illustrationUrl: null, titleFontFamily: null, titleColor: null },
    { slug: 'gamos-002', name: 'Γάμος 002', cardColor: null, illustrationUrl: null, titleFontFamily: null, titleColor: null },
];

function render(picked: string | null, onPick = vi.fn(), uses = true) {
    return renderHook(() => useWizardSaveMyDateThemes({ uses, eventType: 'WEDDING', picked, onPick }));
}

describe('useWizardSaveMyDateThemes', () => {
    it('loads nothing when the wizard does not use them', () => {
        render(null, vi.fn(), false);
        expect(cards.calls.at(-1)).toEqual(['WEDDING', { enabled: false }]);
    });

    it('picks the first theme until the host picks one', () => {
        cards.current = { cards: two, fontFaces: '', isLoading: false };
        const { result } = render(null);
        expect(result.current.pickedSlug).toBe('gamos-001');
        expect(result.current.available).toBe(true);
        expect(result.current.options.map((option) => option.selected)).toEqual([true, false]);
    });

    it('keeps a picked theme that is still listed', () => {
        cards.current = { cards: two, fontFaces: '', isLoading: false };
        const { result } = render('gamos-002');
        expect(result.current.pickedSlug).toBe('gamos-002');
        expect(result.current.options.map((option) => option.selected)).toEqual([false, true]);
    });

    it('passes a pick on as the slug', () => {
        cards.current = { cards: two, fontFaces: '', isLoading: false };
        const onPick = vi.fn();
        const { result } = render(null, onPick);
        act(() => result.current.select(invitationThemeChoice('gamos-002')));
        expect(onPick).toHaveBeenCalledWith('gamos-002');
    });

    it('names a theme by its slug', () => {
        cards.current = { cards: two, fontFaces: '', isLoading: false };
        const { result } = render(null);
        expect(result.current.nameOf('gamos-002')).toBe('Γάμος 002');
    });

    it('is not available once loaded with no themes', () => {
        cards.current = { cards: [], fontFaces: '', isLoading: false };
        const { result } = renderHook(() => useWizardSaveMyDateThemes({ uses: true, eventType: 'BIRTHDAY', picked: null, onPick: vi.fn() }));
        expect(result.current.available).toBe(false);
        expect(result.current.pickedSlug).toBeNull();
    });
});
