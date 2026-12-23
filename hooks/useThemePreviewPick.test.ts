import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useThemePreviewPick } from '@/hooks/useThemePreviewPick';
import { invitationThemeChoice } from '@/lib/feedThemes';

describe('useThemePreviewPick', () => {
    it('starts closed', () => {
        const { result } = renderHook(() => useThemePreviewPick(vi.fn()));
        expect(result.current.previewSlug).toBeNull();
        expect(result.current.shownSlug).toBeNull();
    });

    it('opens a theme', () => {
        const { result } = renderHook(() => useThemePreviewPick(vi.fn()));
        act(() => result.current.open('gamos-002'));
        expect(result.current.previewSlug).toBe('gamos-002');
        expect(result.current.shownSlug).toBe('gamos-002');
    });

    it('keeps the shown theme after close, so the closing modal keeps its content', () => {
        const select = vi.fn();
        const { result } = renderHook(() => useThemePreviewPick(select));
        act(() => result.current.open('gamos-002'));
        act(() => result.current.close());
        expect(result.current.previewSlug).toBeNull();
        expect(result.current.shownSlug).toBe('gamos-002');
        expect(select).not.toHaveBeenCalled();
    });

    it('picks the theme as an invitation choice and closes', () => {
        const select = vi.fn();
        const { result } = renderHook(() => useThemePreviewPick(select));
        act(() => result.current.open('gamos-002'));
        act(() => result.current.pick('gamos-002'));
        expect(select).toHaveBeenCalledWith(invitationThemeChoice('gamos-002'));
        expect(result.current.previewSlug).toBeNull();
        expect(result.current.shownSlug).toBe('gamos-002');
    });

    it('shows the newly opened theme when another is opened', () => {
        const { result } = renderHook(() => useThemePreviewPick(vi.fn()));
        act(() => result.current.open('gamos-001'));
        act(() => result.current.close());
        act(() => result.current.open('gamos-002'));
        expect(result.current.shownSlug).toBe('gamos-002');
    });
});
