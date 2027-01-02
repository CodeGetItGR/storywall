import type { FeedItem } from '@/lib/feed/partnerBranding';

// The host's photo prompt between the posts (owner, 2026-12-28): one in the whole feed, from 3 posts on. It starts after
// post 1, each new post takes it one place down, and after post 5 the next one brings it back up.
const PROMPT_FROM_POSTS = 3;
const PROMPT_PLACES = 5;

/**
 * The 1-based post the prompt follows, or null for no prompt. postCount: all the event's posts, not only the loaded
 * ones, so the prompt stays put while older ones load. always: a host's, who writes it there: a shorter feed has it
 * after its last post.
 */
export function promptPosition(postCount: number, always: boolean): number | null {
    if (postCount >= PROMPT_FROM_POSTS) return ((postCount - PROMPT_FROM_POSTS) % PROMPT_PLACES) + 1;
    return always && postCount > 0 ? postCount : null;
}

/** The feed's cards with the prompt right after its post. Its key never changes, so a host's open text box moves with it. */
export function withPromptCard(items: FeedItem[], postCount: number, always: boolean): FeedItem[] {
    const position = promptPosition(postCount, always);
    return items.flatMap((item): FeedItem[] => (item.kind === 'post' && item.index + 1 === position ? [item, { kind: 'prompt', key: 'prompt' }] : [item]));
}
