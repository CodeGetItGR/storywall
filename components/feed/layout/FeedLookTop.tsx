import { Fragment, type ReactNode } from 'react';

import { FeedBlockShell } from '@/components/feed/layout/FeedBlockShell';
import { FeedLook, FeedNative } from '@/components/feed/layout/FeedLook';
import { FeedThemedCover } from '@/components/feed/layout/FeedThemedCover';
import { FeedTopFrame, type FeedTopParts, type FeedTopProps } from '@/components/feed/layout/FeedTopFrame';
import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { shellsFeedBlock } from '@/lib/feedLayout';
import type { InvitationSection as Section } from '@/lib/invitation/sections';

// How the invitation look draws each piece of the frame. Edit mode wraps these in its tools.
export function feedLookParts(view: FeedTopView): FeedTopParts {
    const { ctx, sections, themeId } = view;
    const native = (content: ReactNode) => <FeedNative>{content}</FeedNative>;
    return {
        block: (section: Section, content: ReactNode) =>
            shellsFeedBlock(themeId, section) ? (
                <FeedBlockShell key={section.id} section={section} index={sections.indexOf(section)} ctx={ctx}>
                    {native(content)}
                </FeedBlockShell>
            ) : (
                <Fragment key={section.id}>{native(content)}</Fragment>
            ),
        cover: (section: Section, content: ReactNode) => (
            <FeedThemedCover section={section} ctx={ctx}>
                {content}
            </FeedThemedCover>
        ),
        native,
        invitation: (section: Section) => <InvitationSection key={section.id} section={section} index={sections.indexOf(section)} ctx={ctx} />,
        feed: (section: Section, content: ReactNode) => (
            <FeedNative key={section.id} sectionId={section.id}>
                {content}
            </FeedNative>
        ),
    };
}

// The top of the feed in the invitation look: theme fonts, colours and effects, with Save my date
// blocks. FeedTop loads it only for a layout that uses the look, so the plain feed skips its styles.
export function FeedLookTop(props: FeedTopProps) {
    // Social Feed's top sits on the page: the theme's own backgrounds belong to the invitation.
    const view = props.mode === 'feed' ? { ...props.view, ctx: props.view.pageCtx } : props.view;
    return (
        <FeedLook ctx={view.ctx} lang={view.lang} fontFaces={view.fontFaces}>
            <FeedTopFrame {...props} view={view} parts={feedLookParts(view)} />
        </FeedLook>
    );
}
