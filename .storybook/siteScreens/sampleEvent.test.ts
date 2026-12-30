import { describe, expect, it } from 'vitest';

import { locales } from '@/i18n/config';

import { sampleFeed } from './sampleEvent';

describe('sampleFeed', () => {
    it.each(locales)('never has a comment from before its post (%s)', (locale) => {
        const { dance, party, church, justNow, home } = sampleFeed(locale);
        for (const post of [dance, party, church, justNow, ...home]) {
            for (const comment of post.recentComments) {
                expect(Date.parse(comment.createdAt), post.id).toBeGreaterThanOrEqual(Date.parse(post.createdAt));
            }
        }
    });
});
