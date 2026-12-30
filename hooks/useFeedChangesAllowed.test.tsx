import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedChangesAllowed } from '@/hooks/useFeedChangesAllowed';

const mocks = vi.hoisted(() => ({ flag: true, mode: 'standard' }));
vi.mock('@/providers/FeedEditorFlagProvider', () => ({ useFeedEditorEnabled: () => mocks.flag }));
vi.mock('@/providers/EventProvider', () => ({ useContentAccessMode: () => mocks.mode }));

beforeEach(() => {
    mocks.flag = true;
    mocks.mode = 'standard';
});

describe('useFeedChangesAllowed', () => {
    it('follows the feed editor on a real event', () => {
        expect(renderHook(useFeedChangesAllowed).result.current).toBe(true);
        mocks.flag = false;
        expect(renderHook(useFeedChangesAllowed).result.current).toBe(false);
    });

    it('is off for a demo visitor, who only looks', () => {
        mocks.mode = 'demoVisitor';
        expect(renderHook(useFeedChangesAllowed).result.current).toBe(false);
    });
});
