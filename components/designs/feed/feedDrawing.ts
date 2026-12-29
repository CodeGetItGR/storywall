import type { ComponentProps, ReactNode } from 'react';

import type { DesignSection } from '@/components/designs/DesignSection';
import type { AppDesignWords } from '@/hooks/useDesignWords';
import type { FeedTopDesign } from '@/hooks/useFeedTop';
import type { DesignWords } from '@/lib/designs/format';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

// What a saved section of the event's invitation is drawn with, when the design has one for it.
export type FeedDrawing<T extends InvitationSection['type'] = InvitationSection['type']> = {
    section: Extract<InvitationSection, { type: T }>;
    // Goes to DesignSection as it is.
    base: Pick<ComponentProps<typeof DesignSection>, 'pack' | 'urls' | 'name' | 'id' | 'section' | 'lang' | 'ctx' | 'added'>;
    // The design's own words for the section, and the app's.
    words: Record<string, DesignWords>;
    app: AppDesignWords;
    ctx: RenderContext;
    // Who looks at it, and the event.
    design: FeedTopDesign;
    still: boolean;
    // The host is editing it.
    isEditing: boolean;
    // The host looks at it, editing or not: what they left empty has its hint (isHostView).
    isHost: boolean;
    // The guest's reply. Null when there is none to give, or its section is hidden.
    reply: ReactNode | null;
    // The app's own drawing of the section, for what a design has no look for.
    plain: ReactNode;
};

// All that a section needs when everything in it is saved in the invitation. The preview for admins has no more than this.
export type SavedDrawing<T extends InvitationSection['type']> = Pick<FeedDrawing<T>, 'section' | 'base' | 'words' | 'ctx' | 'isHost'>;
