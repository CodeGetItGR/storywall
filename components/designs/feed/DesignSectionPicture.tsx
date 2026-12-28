import * as Sentry from '@sentry/nextjs';
import { type ReactElement, useMemo } from 'react';

import { DESIGN_FONT_CLASSES } from '@/components/designs/designFonts';
import { DesignRoot } from '@/components/designs/DesignRoot';
import { FeedDesignSection } from '@/components/designs/feed/FeedDesignSection';
import { InvitationText } from '@/components/saveMyDate/invitation/InvitationText';
import { useDesignWords } from '@/hooks/useDesignWords';
import type { FeedTopDesign } from '@/hooks/useFeedTop';
import { readFeedDesign } from '@/lib/designs/feedDesign';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { TextRenderer } from '@/lib/invitation/textEditing';
import { cn } from '@/lib/utils';

type DesignSectionPictureProps = {
    design: FeedTopDesign;
    section: InvitationSection;
    ctx: RenderContext;
    lang: string;
    // The app's own picture of the section, for what the design can't draw.
    plain: ReactElement;
};

// The host's side of a text, with nobody typing in it: an empty one has its hint, as in the pictures of other themes.
const hostText: TextRenderer = (text) => <InvitationText {...text} />;

// One section on its own as a design draws it, still: its picture in the Add section list.
export function DesignSectionPicture({ design, section, ctx, lang, plain }: DesignSectionPictureProps) {
    const { slug, pack, urls } = design;
    const read = useMemo(() => readFeedDesign(slug, pack, urls), [slug, pack, urls]);
    const app = useDesignWords();
    const drawn = useMemo(() => ({ ...ctx, renderText: hostText }), [ctx]);
    if (!read) return plain;

    const words = lang === 'en' ? 'en' : 'el';
    const { title, body } = ctx.theme.fonts;
    return (
        <Sentry.ErrorBoundary fallback={plain}>
            <div className={cn('dz_page', DESIGN_FONT_CLASSES)}>
                <DesignRoot pack={read.pack} urls={read.urls} lang={words} titleFont={title} bodyFont={body} still editing>
                    <FeedDesignSection
                        section={section}
                        pack={read.pack}
                        urls={read.urls}
                        lang={words}
                        app={app}
                        ctx={drawn}
                        design={design}
                        still
                        reply={null}
                        plain={plain}
                    />
                </DesignRoot>
            </div>
        </Sentry.ErrorBoundary>
    );
}
