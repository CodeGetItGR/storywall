import { describe, expect, it } from 'vitest';

import type { PostResponseDto } from '@/lib/api/types';
import { withPartnerCards } from '@/lib/feed/partnerBranding';
import { promptPosition, withPromptCard } from '@/lib/feed/promptCards';

const posts = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `p${index + 1}` }) as PostResponseDto);
const drawn = (items: ReturnType<typeof withPromptCard>) => items.map((item) => (item.kind === 'post' ? item.post.id : item.kind));

describe('photo prompt place', () => {
    it('is nowhere until the feed has 3 posts', () => {
        expect([0, 1, 2].map((count) => promptPosition(count, false))).toEqual([null, null, null]);
    });

    it('starts after post 1, goes one place down with every new post, and comes back up after post 5', () => {
        expect([3, 4, 5, 6, 7, 8, 9].map((count) => promptPosition(count, false))).toEqual([1, 2, 3, 4, 5, 1, 2]);
    });

    it('follows the last post of a shorter feed for a host, who writes it there', () => {
        expect([0, 1, 2, 3].map((count) => promptPosition(count, true))).toEqual([null, 1, 2, 1]);
    });
});

describe('withPromptCard', () => {
    it('puts one prompt in the whole feed, however long it is', () => {
        for (let count = 3; count <= 60; count++) {
            const items = withPromptCard(withPartnerCards(posts(count), null), count, false);
            expect(items.filter((item) => item.kind === 'prompt')).toHaveLength(1);
        }
    });

    it('stays in its place while older posts load', () => {
        const total = 33;
        const places = [20, 33].map((loaded) => drawn(withPromptCard(withPartnerCards(posts(loaded), null), total, false)).indexOf('prompt'));
        expect(places).toEqual([1, 1]);
    });

    it('goes right after its post, before a partner card in the same gap', () => {
        const items = withPromptCard(withPartnerCards(posts(4), { firstAfter: 2, every: 0 }), 4, false);
        expect(drawn(items)).toEqual(['p1', 'p2', 'prompt', 'partner', 'p3', 'p4']);
    });

    it('leaves a feed under 3 posts as it is for a guest', () => {
        expect(drawn(withPromptCard(withPartnerCards(posts(2), null), 2, false))).toEqual(['p1', 'p2']);
    });
});
