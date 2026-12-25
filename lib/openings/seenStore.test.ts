import { afterEach, describe, expect, it, vi } from 'vitest';

import { markOpeningSeen, openingSeen, subscribeOpeningSeen } from '@/lib/openings/seenStore';

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('seenStore', () => {
    it('remembers each event by itself', () => {
        markOpeningSeen('e-1');
        expect(openingSeen('e-1')).toBe(true);
        expect(openingSeen('e-2')).toBe(false);
    });

    it('tells the page once', () => {
        const listener = vi.fn();
        const stop = subscribeOpeningSeen(listener);
        markOpeningSeen('e-3');
        markOpeningSeen('e-3');
        stop();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('remembers for the visit when the browser blocks storage', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        expect(openingSeen('e-4')).toBe(false);
        markOpeningSeen('e-4');
        expect(openingSeen('e-4')).toBe(true);
    });
});
