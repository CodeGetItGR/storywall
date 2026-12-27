import type { FeedTopParts } from '@/components/feed/layout/FeedTopFrame';

// The frame's pieces while the host previews the feed: drawn as for guests, taking no taps (a link would lose the
// unsaved changes).
export function feedPreviewParts(base: FeedTopParts): FeedTopParts {
    return {
        block: (section, content, endLine) => (
            <div key={section.id} inert>
                {base.block(section, content, endLine)}
            </div>
        ),
        cover: base.cover,
        native: base.native,
        invitation: (section, endLine) => (
            <div key={section.id} inert>
                {base.invitation(section, endLine)}
            </div>
        ),
        feed: (section, content) => (
            <div key={section.id} inert>
                {base.feed(section, content)}
            </div>
        ),
    };
}
