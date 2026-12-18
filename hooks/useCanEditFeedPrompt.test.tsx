import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

import { useCanEditFeedPrompt } from './useCanEditFeedPrompt';

function flag(enabled: boolean) {
    return function Wrapper({ children }: { children: ReactNode }) {
        return <FeedEditorFlagProvider enabled={enabled}>{children}</FeedEditorFlagProvider>;
    };
}

describe('useCanEditFeedPrompt', () => {
    it('lets a host edit while the event can change, with the feed editor on', () => {
        expect(renderHook(() => useCanEditFeedPrompt({ status: 'ACTIVE' }, true), { wrapper: flag(true) }).result.current).toBe(true);
    });

    it('refuses guests, a draft event and the editor turned off', () => {
        expect(renderHook(() => useCanEditFeedPrompt({ status: 'ACTIVE' }, false), { wrapper: flag(true) }).result.current).toBe(false);
        expect(renderHook(() => useCanEditFeedPrompt({ status: 'DRAFT' }, true), { wrapper: flag(true) }).result.current).toBe(false);
        expect(renderHook(() => useCanEditFeedPrompt({ status: 'ACTIVE' }, true), { wrapper: flag(false) }).result.current).toBe(false);
    });
});
