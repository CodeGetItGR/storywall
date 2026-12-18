import type { FeedItem } from '@/lib/feed/partnerBranding';

// The host's photo prompt between the posts (owner, 2026-12-11): after post 2, then every 5 posts, so it stays near
// whatever the guest is reading.
export const PROMPT_FIRST_AFTER = 2;
export const PROMPT_EVERY = 5;
// The slot of the one prompt a feed without posts draws (KAN-344). The prompts between posts use their cards' keys.
export const PROMPT_ONLY_SLOT = 'prompt';

/** Whether the prompt follows the post at this 1-based position. A feed shorter than the first slot gets it after its last post. */
export function isPromptSlot(position: number, postCount: number): boolean {
    if (position < 1 || position > postCount) return false;
    if (postCount < PROMPT_FIRST_AFTER) return position === postCount;
    return position >= PROMPT_FIRST_AFTER && (position - PROMPT_FIRST_AFTER) % PROMPT_EVERY === 0;
}

/** The feed's cards with the prompt right after each of its posts' slots. */
export function withPromptCards(items: FeedItem[], postCount: number): FeedItem[] {
    return items.flatMap((item) => {
        if (item.kind !== 'post' || !isPromptSlot(item.index + 1, postCount)) return [item];
        return [item, { kind: 'prompt', key: `prompt-${item.index + 1}` }];
    });
}
