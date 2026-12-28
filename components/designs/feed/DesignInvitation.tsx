import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { ownTexts } from '@/lib/designs/values/words';

// The invitation's wording. On a new event guests read the general one until the host writes theirs; the host has it as a hint.
export function DesignInvitation({ section, base, words, ctx }: FeedDrawing<'invitation'>) {
    const { text } = section.data;
    const shown = text.trim() || ctx.renderText ? text : (ctx.readyText ?? text);
    return <DesignSection {...base} values={{ texts: { ...ownTexts(words, base.lang, section), text: { shown, path: 'text' } }, items: [] }} />;
}
