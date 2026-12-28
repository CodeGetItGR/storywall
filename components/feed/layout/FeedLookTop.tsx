import { Fragment, type ReactNode } from 'react';

import { FeedBlockShell } from '@/components/feed/layout/FeedBlockShell';
import { FeedLook, FeedNative } from '@/components/feed/layout/FeedLook';
import { FeedThemedCover } from '@/components/feed/layout/FeedThemedCover';
import { FeedTopFrame, type FeedTopParts, type FeedTopProps } from '@/components/feed/layout/FeedTopFrame';
import { PageEndLine } from '@/components/feed/layout/PageEndLine';
import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import { DefaultLookContext } from '@/hooks/useDefaultLookContext';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { shellsFeedBlock } from '@/lib/feedLayout';
import type { InvitationSection as Section } from '@/lib/invitation/sections';

// How the invitation look draws each piece of the frame. Edit mode wraps these in its tools.
// coverBand: the theme's band on the cover's bottom edge.
export function feedLookParts(view: FeedTopView, coverBand = true): FeedTopParts {
    const { ctx, sections, themeId, defaultLook } = view;
    const native = (content: ReactNode) => <FeedNative>{content}</FeedNative>;
    const closing = (endLine: ReactNode) => endLine && <FeedNative>{endLine}</FeedNative>;
    return {
        block: (section: Section, content: ReactNode, endLine?: ReactNode) =>
            defaultLook || shellsFeedBlock(themeId, section) ? (
                // The default look's cover sits straight on the page.
                <FeedBlockShell
                    key={section.id}
                    section={section}
                    index={sections.indexOf(section)}
                    ctx={ctx}
                    bare={Boolean(defaultLook) && section.type === 'feedCover'}
                    band={coverBand || section.type !== 'feedCover'}
                    endLine={closing(endLine)}
                >
                    {native(content)}
                </FeedBlockShell>
            ) : (
                <Fragment key={section.id}>
                    {native(content)}
                    {closing(endLine && <PageEndLine>{endLine}</PageEndLine>)}
                </Fragment>
            ),
        cover: (section: Section, content: ReactNode) => (
            <DefaultLookContext.Provider value={defaultLook}>
                <FeedThemedCover section={section} ctx={ctx}>
                    {content}
                </FeedThemedCover>
            </DefaultLookContext.Provider>
        ),
        native,
        invitation: (section: Section, endLine?: ReactNode) => (
            <InvitationSection key={section.id} section={section} index={sections.indexOf(section)} ctx={ctx} endLine={closing(endLine)} />
        ),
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
    // The default look (KAN-346) is the Invitation's alone.
    const onPage = props.mode === 'feed' || (props.view.defaultLook !== null && props.mode !== 'invitation');
    const view = onPage ? { ...props.view, ctx: props.view.pageCtx, defaultLook: null } : props.view;
    // Elsewhere the name and the shortcuts sit where the band would lie (owner, 2026-12-28).
    const coverBand = props.mode === 'invitation';
    return (
        <FeedLook ctx={view.ctx} lang={view.lang} fontFaces={view.fontFaces}>
            <FeedTopFrame {...props} view={view} parts={feedLookParts(view, coverBand)} />
        </FeedLook>
    );
}
