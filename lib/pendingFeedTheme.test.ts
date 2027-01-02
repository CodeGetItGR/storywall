import { beforeEach, describe, expect, it } from 'vitest';

import { forgetPendingFeedTheme, PENDING_FEED_THEME_KEY, readPendingFeedTheme, rememberPendingFeedTheme } from '@/lib/pendingFeedTheme';

describe('pendingFeedTheme', () => {
    beforeEach(() => window.localStorage.clear());

    it('keeps one slug per event', () => {
        rememberPendingFeedTheme('e1', 'gamos-001');
        rememberPendingFeedTheme('e2', 'safari');
        expect(readPendingFeedTheme('e1')).toBe('gamos-001');
        expect(readPendingFeedTheme('e2')).toBe('safari');
    });

    it('forgets one event only', () => {
        rememberPendingFeedTheme('e1', 'gamos-001');
        rememberPendingFeedTheme('e2', 'safari');
        forgetPendingFeedTheme('e1');
        expect(readPendingFeedTheme('e1')).toBeNull();
        expect(readPendingFeedTheme('e2')).toBe('safari');
    });

    it('reads null from missing or broken storage', () => {
        expect(readPendingFeedTheme('e1')).toBeNull();
        window.localStorage.setItem(PENDING_FEED_THEME_KEY, '{not json');
        expect(readPendingFeedTheme('e1')).toBeNull();
        window.localStorage.setItem(PENDING_FEED_THEME_KEY, JSON.stringify({ e1: 7 }));
        expect(readPendingFeedTheme('e1')).toBeNull();
    });
});
