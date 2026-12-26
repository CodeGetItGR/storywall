import { describe, expect, it } from 'vitest';

import { inviteNextPath } from '@/lib/invite/next';

describe('inviteNextPath', () => {
    it('keeps a page of the same event', () => {
        expect(inviteNextPath('/events/e1/tools/gallery', 'e1')).toBe('/events/e1/tools/gallery');
        expect(inviteNextPath('/events/e1/tools/wishbook?tab=all', 'e1')).toBe('/events/e1/tools/wishbook?tab=all');
    });

    it('drops another event, another site or a missing value', () => {
        expect(inviteNextPath('/events/e2/tools/gallery', 'e1')).toBeNull();
        expect(inviteNextPath('/events/e10/tools/gallery', 'e1')).toBeNull();
        expect(inviteNextPath('https://evil.example/events/e1/', 'e1')).toBeNull();
        expect(inviteNextPath('//evil.example/events/e1/', 'e1')).toBeNull();
        expect(inviteNextPath(null, 'e1')).toBeNull();
        expect(inviteNextPath('/events/e1/tools', null)).toBeNull();
    });

    it('drops a path that climbs out of the event', () => {
        expect(inviteNextPath('/events/e1/../e2/feed', 'e1')).toBeNull();
        expect(inviteNextPath('/events/e1//evil.example', 'e1')).toBeNull();
        expect(inviteNextPath('/events/e1/\\evil', 'e1')).toBeNull();
    });
});
