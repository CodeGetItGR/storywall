import '@/components/openings/openings.css';

import { useLocale, useTranslations } from 'next-intl';

import { stagingSlot, stagingThemeMedia, WEDDING_001_THEME } from '@/.storybook/stagingThemes';
import { InvitationCopy } from '@/components/openings/parts/InvitationCopy';
import { INVITATION_FONT_CLASSES } from '@/components/saveMyDate/invitation/invitationFonts';
import { useWindowSize } from '@/hooks/useWindowSize';
import type { EventThemeDto } from '@/lib/api/types';
import { DEFAULT_LOOKS } from '@/lib/defaultLook';
import { WALL_THEME_ID, wallThemeDesign } from '@/lib/feedLayout';
import { feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { defaultThemeLook, feedThemeLook } from '@/lib/feedThemeLook';
import { INVITATION_SCHEMA_VERSION, type InvitationDocument } from '@/lib/invitation/document';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import type { OpeningComponent } from '@/lib/openings/opening';
import { type OpeningLook, openingLook } from '@/lib/openings/openingLook';
import { openingWords } from '@/lib/openings/openingWords';

type DefaultLookName = keyof typeof DEFAULT_LOOKS;

const documentOf = (themeId: string): InvitationDocument => ({ schemaVersion: INVITATION_SCHEMA_VERSION, themeId, overrides: {}, sections: [] });

const COVER = { ...SAMPLE_SECTIONS.feedCover, data: {}, elements: [] } as InvitationSection;
const FRAME = { cover: COVER, middle: [], rsvp: null };

// The look of an invitation on a theme, for stories.
function themeLook(theme: ThemeDesign, tone: PhotoTone): OpeningLook {
    const document = documentOf('theme-1');
    const plain = buildRenderContext(document, theme, stagingThemeMedia);
    return openingLook({
        themeId: document.themeId,
        ctx: { ...plain, ...feedThemeLook(plain, document, FRAME, { slotTone: { top: tone, content: tone } }) },
        backdrop: feedPageBackdrop(document, theme, stagingThemeMedia, tone),
        pageBackground: null,
        defaultLook: null,
        frame: FRAME,
    });
}

// A light painted theme, and a dark one. How light each picture is, as the backend measures it.
export const PAINTED_LOOK = themeLook(WEDDING_001_THEME, { mean: 0.76, dark: 0.68, light: 0.84 });
export const DARK_LOOK = themeLook(
    {
        ...WEDDING_001_THEME,
        colors: { text: '#6b6333', primary: '#a6845e', secondary: '#2F2B2D', buttonBg: '#a98f6a' },
        backgrounds: { ...WEDDING_001_THEME.backgrounds, top: stagingSlot('wedding-005-top'), content: stagingSlot('wedding-005-content') },
    },
    { mean: 0.12, dark: 0.11, light: 0.15 },
);

// A picture with very dark and very light parts, where no one colour reads everywhere.
export const VARIED_LOOK = themeLook(WEDDING_001_THEME, { mean: 0.5, dark: 0.05, light: 0.9 });

// The look of an event that has no theme yet.
export function defaultLook(name: DefaultLookName): OpeningLook {
    const look = DEFAULT_LOOKS[name];
    const document = documentOf(WALL_THEME_ID);
    const plain = buildRenderContext(document, look.theme, stagingThemeMedia);
    return openingLook({
        themeId: document.themeId,
        ctx: { ...plain, ...defaultThemeLook(plain, document, FRAME) },
        backdrop: null,
        pageBackground: null,
        defaultLook: look,
        frame: FRAME,
    });
}

// The look of an event on one of the wall presets.
export function presetLook(theme: EventThemeDto): OpeningLook {
    const document = documentOf(WALL_THEME_ID);
    return openingLook({
        themeId: document.themeId,
        ctx: buildRenderContext(document, wallThemeDesign(theme), stagingThemeMedia),
        backdrop: null,
        pageBackground: null,
        defaultLook: null,
        frame: FRAME,
    });
}

type StoryEventType = 'WEDDING' | 'BAPTISM' | 'BIRTHDAY';

// What an opening writes, for a day in August.
export function storyWords(locale: string, title = 'Μαρία & Γιώργος', eventType: StoryEventType = 'WEDDING') {
    const event = { title, eventType, schedule: { startAt: '2027-08-29T15:00:00Z', timezone: 'Europe/Athens' }, sessions: [] };
    return openingWords(event as unknown as Parameters<typeof openingWords>[0], locale);
}

export type OpeningStageProps = {
    Component: OpeningComponent;
    look: OpeningLook;
    title?: string;
    eventType?: StoryEventType;
    // The moment of the movement to stop at, in milliseconds; closed without one.
    at?: number;
    // Where the guest tapped, as parts of the screen.
    tap?: { x: number; y: number };
    onEnd: () => void;
};

const MIDDLE = { x: 0.5, y: 0.5 };

// An opening by itself on the whole screen, closed or stopped at one moment.
export function OpeningStage({ Component, look, title, eventType, at, tap = MIDDLE, onEnd }: OpeningStageProps) {
    const t = useTranslations('InvitationOpening');
    const locale = useLocale();
    const size = useWindowSize();
    const words = storyWords(locale, title, eventType);

    return (
        <div className={`opening-root fixed inset-0 overflow-hidden ${INVITATION_FONT_CLASSES}`}>
            {/* The invitation it opens onto */}
            <InvitationCopy look={look} size={size} middle={Math.round(size.height * 0.44)} title={words.title} date={words.date} />
            <Component
                key={`${size.width}x${size.height}`}
                {...words}
                look={look}
                size={size}
                hint={t('hint')}
                tap={at === undefined ? null : { x: tap.x * size.width, y: tap.y * size.height }}
                at={at}
                onEnd={onEnd}
            />
        </div>
    );
}
