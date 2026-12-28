import { useMemo } from 'react';

import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { DesignedReplyContext } from '@/hooks/useDesignedReply';
import { useReplyThanks } from '@/hooks/useReplyThanks';
import { ownTexts } from '@/lib/designs/values/words';

// The guest's reply, as every invitation has it, in the design's look (InvitationRsvp). A yes is celebrated.
export function DesignReply({ base, words, reply, isEditing, plain }: FeedDrawing) {
    const { reply: box, onSent } = useReplyThanks();
    const inside = useMemo(() => ({ reply: box, onSent }), [box, onSent]);
    if (!reply) return isEditing ? plain : null;
    const rsvp = () => <DesignedReplyContext.Provider value={inside}>{reply}</DesignedReplyContext.Provider>;
    return <DesignSection {...base} values={{ texts: ownTexts(words, base.lang, base.section), items: [] }} parts={{ rsvp }} />;
}
