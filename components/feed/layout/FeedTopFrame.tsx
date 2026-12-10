import { Fragment, type ReactNode } from 'react';

import { FeedTextColor } from '@/components/feed/layout/FeedTextColor';
import { FeedCoverFrameContext, type FeedCoverFrameTools } from '@/hooks/useFeedCoverFrameContext';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { type FeedAddPlace, isHostBlock } from '@/lib/feedEditing';
import type { GraduatePhotoTool } from '@/lib/feedGraduates';
import type { FeedPageMode } from '@/lib/feedMode';
import { coverFrame } from '@/lib/feedThemeFrame';
import { type FeedTopArt, feedTopArt } from '@/lib/feedTopArt';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

// What edit mode adds to a Graduation event's cover (KAN-306): the first graduate's add and the photo tools on the top.
export type FeedCoverTools = {
    onAddGraduate?: () => void;
    graduatePhotoTool?: GraduatePhotoTool;
    // The theme's frame on the cover (KAN-329): move and zoom the photo, add the cover photo.
    frame?: FeedCoverFrameTools;
};

// What a cover drawn by a function is given besides the art and its block: the top's render context (the graduates'
// photos are among its media) and edit mode's tools.
export type FeedCoverTop = FeedCoverTools & { ctx: RenderContext };

export type FeedTopProps = {
    view: FeedTopView;
    // Which mode is on screen; 'single' (no Save my date) is the one page with everything.
    mode?: FeedPageMode;
    // The Invitation | Social Feed pill, under the cover.
    modeSwitch?: ReactNode;
    // Edit mode's Theme, Cancel and Save, under the cover or the switch's room; a host's Edit pencil on a page without a switch.
    editRow?: ReactNode;
    // Social Feed mode's date + place row, under the pill.
    dateRow?: ReactNode;
    // A Graduation event's date + place row with its buttons (KAN-306), given the layout's cover block and the top's
    // context; null when the graduates don't take the top. It takes the date row's place, in both modes.
    graduatesRow?: (coverSection: InvitationSection, ctx: RenderContext) => ReactNode;
    // A function is given the theme's top illustration in the invitation (null elsewhere), the layout's cover block
    // and the top's context.
    cover: ReactNode | ((topArt: FeedTopArt | null, coverSection: InvitationSection, top: FeedCoverTop) => ReactNode);
    // Edit mode's tools on the cover, passed to a cover drawn by a function.
    coverTools?: FeedCoverTools;
    stories: ReactNode;
    // null when today's rules don't ask this member to reply.
    rsvp: ReactNode | null;
    // What a feed module block draws (plan 7c). Without it, module blocks draw nothing.
    moduleBlock?: (section: InvitationSection) => ReactNode;
    // Edit mode's "+ Add section" rows (plan 7c): one after each host block; with none, one row (null).
    between?: (place: FeedAddPlace) => ReactNode;
    // Draws one of Feed mode's sections (FeedModeSection), given by the page.
    feedSection?: (section: InvitationSection) => ReactNode;
    // Edit mode's Add section row after the feed sections.
    afterFeed?: ReactNode;
    // The signed-out page (KAN-246): the date row under the cover in every mode, and the locks of members-only
    // sections, drawn after the block they followed (null: before the first one).
    signedOut?: boolean;
    locked?: (after: string | null) => ReactNode;
};

// How the frame draws its pieces: plainly, or in the invitation look (FeedLookTop).
export type FeedTopParts = {
    // One of the feed's own blocks.
    block: (section: InvitationSection, content: ReactNode) => ReactNode;
    // Today's markup that is not a block: stories and the switch.
    native: (content: ReactNode) => ReactNode;
    // A Save my date block.
    invitation: (section: InvitationSection) => ReactNode;
    // One of Feed mode's sections: the app's own look, on the page.
    feed: (section: InvitationSection, content: ReactNode) => ReactNode;
};

// The plain feed: today's markup with nothing around it. Its layout holds only the feed's own blocks.
export const PLAIN_PARTS: FeedTopParts = {
    block: (section, content) => <Fragment key={section.id}>{content}</Fragment>,
    native: (content) => content,
    invitation: () => null,
    // A box ☰ can scroll to (KAN-320).
    feed: (section, content) => (
        <div key={section.id} data-section-id={section.id}>
            {content}
        </div>
    ),
};

// The top of the feed in its fixed frame. Invitation: cover, switch, the host's blocks (RSVP among them on Save my
// date), RSVP last otherwise. Social Feed: cover, switch, the date row, stories, feed sections (posts follow on the
// page). One page: everything, nothing folded, the feed sections last. The edit row sits under the switch, or under the cover without one.
export function FeedTopFrame({
    view,
    mode = 'single',
    modeSwitch,
    editRow,
    dateRow,
    graduatesRow,
    cover,
    coverTools,
    stories,
    rsvp,
    moduleBlock,
    between,
    feedSection,
    afterFeed,
    signedOut = false,
    locked,
    parts,
}: FeedTopProps & { parts: FeedTopParts }) {
    const { frame } = view;
    const invitation = mode !== 'feed';
    const graduatesDateRow = graduatesRow?.(frame.cover, view.ctx) ?? null;
    const coverContent =
        typeof cover === 'function'
            ? cover(mode === 'invitation' ? feedTopArt(view.ctx) : null, frame.cover, { ...coverTools, ctx: view.ctx })
            : cover;
    // The theme's frame takes the banner's place in Invitation mode (KAN-329).
    const coverFrameElement = mode === 'invitation' ? coverFrame(frame.cover, view.ctx) : null;
    const framed = coverFrameElement && { element: coverFrameElement, cover: frame.cover, ctx: view.ctx, tools: coverTools?.frame };
    // RSVP is in the middle on Save my date (lib/feedLayout feedFrame); it draws only while today's rules ask.
    const drawMiddle = (section: InvitationSection) => {
        if (section.type === 'feedRsvp') return rsvp ? parts.block(section, rsvp) : null;
        if (section.type === 'feedModule') return moduleBlock ? parts.block(section, moduleBlock(section)) : null;
        return parts.invitation(section);
    };
    const options = { rsvpMoves: view.rsvpMoves };
    // A lock is the app's own markup, drawn on the page like the switch.
    const lockAt = (after: string | null) => {
        const content = locked?.(after);
        return content ? parts.native(content) : null;
    };
    const hasHostBlocks = frame.middle.some((section) => isHostBlock(section, options));
    const middle = frame.middle.map((section) => (
        <Fragment key={section.id}>
            {drawMiddle(section)}
            {lockAt(section.id)}
            {between && isHostBlock(section, options) && between({ after: section.id })}
        </Fragment>
    ));

    const feed = (
        <>
            {feedSection && frame.feed.map((section) => parts.feed(section, <FeedTextColor section={section}>{feedSection(section)}</FeedTextColor>))}
            {afterFeed}
        </>
    );

    return (
        <>
            {/* Cover */}
            {parts.block(
                frame.cover,
                <FeedCoverFrameContext.Provider value={framed}>
                    <FeedTextColor section={frame.cover}>{coverContent}</FeedTextColor>
                </FeedCoverFrameContext.Provider>,
            )}

            {/* Invitation | Social Feed switch */}
            {modeSwitch && parts.native(modeSwitch)}

            {/* Theme, Cancel and Save, or the Edit pencil */}
            {editRow && parts.native(editRow)}

            {/* Date and place: in the cover's text colour */}
            {graduatesDateRow
                ? parts.native(<FeedTextColor section={frame.cover}>{graduatesDateRow}</FeedTextColor>)
                : (mode === 'feed' || signedOut) && dateRow && parts.native(<FeedTextColor section={frame.cover}>{dateRow}</FeedTextColor>)}

            {/* Stories */}
            {mode !== 'invitation' && stories && parts.native(stories)}

            {/* Feed sections: under the stories in Feed mode */}
            {mode === 'feed' && feed}

            {/* Invitation sections, and the locks of members-only ones */}
            {invitation && lockAt(null)}
            {invitation && middle}
            {invitation && between && !hasHostBlocks && between(null)}

            {/* RSVP */}
            {invitation && frame.rsvp && rsvp && parts.block(frame.rsvp, rsvp)}

            {/* Feed sections: right above the posts on the one page */}
            {mode === 'single' && feed}
        </>
    );
}
