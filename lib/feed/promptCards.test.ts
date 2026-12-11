import { describe, expect, it } from 'vitest';

import type { PostResponseDto } from '@/lib/api/types';
import { withPartnerCards } from '@/lib/feed/partnerBranding';
import { isPromptSlot, withPromptCards } from '@/lib/feed/promptCards';

const posts = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `p${index + 1}` }) as PostResponseDto);
const slots = (postCount: number) => Array.from({ length: postCount }, (_, index) => index + 1).filter((position) => isPromptSlot(position, postCount));

describe('photo prompt slots', () => {
    it('follows post 2, then every 5 posts', () => {
        expect(slots(13)).toEqual([2, 7, 12]);
    });

    it('follows the last post of a shorter feed', () => {
        expect(slots(1)).toEqual([1]);
        expect(slots(2)).toEqual([2]);
    });

    it('has no slot without posts', () => {
        expect(slots(0)).toEqual([]);
    });
});

describe('withPromptCards', () => {
    it('puts the prompt right after its posts, before a partner card in the same gap', () => {
        const items = withPromptCards(withPartnerCards(posts(3), { firstAfter: 2, every: 0 }), 3);
        expect(items.map((item) => (item.kind === 'post' ? item.post.id : item.kind))).toEqual(['p1', 'p2', 'prompt', 'partner', 'p3']);
    });
});
