import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import type { Globals } from 'storybook/internal/types';

import { ContactLinkTool } from '@/components/saveMyDate/editor/popup/ContactLinkTool';
import { LinkButtonTool } from '@/components/saveMyDate/editor/popup/LinkButtonTool';
import { InvitationRenderer } from '@/components/saveMyDate/invitation/InvitationRenderer';
import { useSectionHinter } from '@/hooks/useSectionHinter';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationDocument } from '@/lib/invitation/document';
import { INVITATION_LABELS, type InvitationLabels } from '@/lib/invitation/labels';
import { buildRenderContext, type MediaResolver, type RenderContext, type ScheduleNoter } from '@/lib/invitation/render';
import type { RsvpSender } from '@/lib/invitation/rsvp';
import type { InvitationRsvpState } from '@/lib/invitation/rsvpSessions';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { PREVIEW_THEME, previewDocument, previewMedia } from '@/lib/saveMyDatePreview';

// Shared data for the invitation renderer's stories, built from the samples
// the format tests and the staging preview already use.

type SectionOf<T extends SectionType> = Extract<InvitationSection, { type: T }>;
type SectionExtras<T extends SectionType> = Partial<Omit<SectionOf<T>, 'type' | 'data'>>;

// The preview's top background is a photo; stories use Γάμος 001's painted top from staging instead (see
// stagingThemes.ts, which builds on this theme, so the slot is written out here).
export const STORY_THEME: ThemeDesign = {
    ...PREVIEW_THEME,
    backgrounds: {
        ...PREVIEW_THEME.backgrounds,
        top: { mode: 'cover', mobile: { mediaId: 'wedding-001-top-mobile' }, desktop: { mediaId: 'wedding-001-top-desktop' }, stableRepeat: false },
    },
};
const STAGING_TOP = Object.fromEntries(['mobile', 'desktop'].map((size) => [`wedding-001-top-${size}`, `/storybook-assets/themes/wedding-001-top-${size}.webp`]));

// Theme art the preview doesn't carry. The sample wave transition needs thin,
// see-through art, as real transitions are, or it would fall through to the
// photo below and cover its section.
const WAVE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 90"><path d="M0 45 C240 0 480 90 720 45 S1200 0 1440 45 V90 H0 Z" fill="#b08d57" fill-opacity=".55"/></svg>';
// Graduation photos of fictional Greek graduates (Figma AI, 2026-11-27), so graduation stories
// never fall back to the wedding picture.
const GRADUATION_PHOTOS = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`m-grad-${n}`, `/storybook-assets/graduation/grad-${n}.webp`]));

const STORY_ART: Record<string, string> = { 'm-wave': `data:image/svg+xml,${encodeURIComponent(WAVE)}`, ...GRADUATION_PHOTOS, ...STAGING_TOP };

// Every sample photo resolves to an image in public/images.
export const storyInvitationMedia: MediaResolver = (mediaId) => previewMedia(mediaId) ?? STORY_ART[mediaId] ?? '/images/couple-hero.png';

export const LONG_TITLE = 'Με μεγάλη χαρά και αγάπη σας προσκαλούμε στη μεγάλη μας μέρα';
const GRADUATE_NAMES = ['Μαρία', 'Νίκος', 'Ελένη', 'Γιώργος', 'Άννα', 'Κώστας'];
const DEGREES = ['Πτυχίο Νομικής', 'Πτυχίο Πληροφορικής', 'Πτυχίο Ιατρικής', 'Πτυχίο Οικονομικών', 'Πτυχίο Αρχιτεκτονικής', 'Πτυχίο Φυσικής'];

// Graduates for the Graduates stories, each with a graduation photo of their own.
export function storyGraduates(count: number, withPhotos = true) {
    return GRADUATE_NAMES.slice(0, count).map((name, index) => ({
        id: `graduate-${index}`,
        name,
        degree: DEGREES[index],
        university: 'ΑΠΘ',
        ...(withPhotos ? { photo: { source: 'media' as const, mediaId: `m-grad-${index + 1}` } } : {}),
    }));
}

const FUN_FACTS = ['Παίζει κιθάρα', 'Έχει ταξιδέψει σε 12 χώρες', 'Θέλει να γίνει δικαστής'];

// The Graduates cards' fun facts (KAN-306): three for the first graduate, one for the second, none for the rest.
export function withStoryFacts<T extends object>(graduates: T[]): (T & { facts?: string[] })[] {
    return graduates.map((graduate, index) => (index < 2 ? { ...graduate, facts: FUN_FACTS.slice(0, index === 0 ? 3 : 1) } : graduate));
}

export const LONG_UNIVERSITY = 'Εθνικό και Καποδιστριακό Πανεπιστήμιο Αθηνών';
export const LONG_NAME = 'Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου';
export const LONG_TEXT =
    'Με μεγάλη χαρά σας προσκαλούμε να μοιραστείτε μαζί μας την πιο όμορφη μέρα της ζωής μας. Μετά την τελετή θα γιορτάσουμε όλοι μαζί με φαγητό, μουσική και χορό μέχρι το πρωί.\nΘα χαρούμε πολύ να σας δούμε εκεί.';

export const DARK_BACKGROUND = '#2f2b2d';

// The text sections of the staging preview sit on the plain content background,
// so their text is readable. The top section keeps its photo.
function onContentBackground<T extends InvitationSection>(section: T): T {
    if (section.type === 'top' || section.style.background.kind !== 'theme') return section;
    return { ...section, style: { ...section.style, background: { kind: 'theme', slot: 'content' } } };
}

// Effects move, so they stay out of these stories. Each effect has its own.
function withoutEffect<T extends InvitationSection>(section: T): T {
    return { ...section, style: { ...section.style, effect: undefined } };
}

// A sample section with some of its data replaced.
export function storySection<T extends SectionType>(type: T, data: Partial<SectionOf<T>['data']> = {}, extras: SectionExtras<T> = {}): SectionOf<T> {
    const sample = SAMPLE_SECTIONS[type] as unknown as SectionOf<T>;
    const section = { ...sample, data: { ...sample.data, ...data }, ...extras } as SectionOf<T>;
    return withoutEffect(extras.style ? section : onContentBackground(section));
}

// A dark, solid background: the theme's automatic contrast turns the text white.
export function onDark<T extends InvitationSection>(section: T): T {
    return { ...section, style: { ...section.style, background: { kind: 'color', color: DARK_BACKGROUND } } };
}

// The same section as the staging preview draws it.
export function previewSection<T extends SectionType>(type: T): SectionOf<T> {
    return previewDocument().sections.find((section) => section.type === type) as SectionOf<T>;
}

const PEOPLE = ['Γιώργος', 'Άννα', 'Κώστας', 'Δήμητρα', 'Νίκος', 'Ελένη'];

export function storyPeople(count: number, withPhotos = true) {
    return PEOPLE.slice(0, count).map((name, index) => ({
        id: `person-${index}`,
        name,
        ...(withPhotos ? { photo: { source: 'media' as const, mediaId: 'm-g1' } } : {}),
    }));
}

export const STORY_DECORATION = { image: { source: 'theme' as const, assetId: 'el-leaf' }, width: 180 };

export const ALL_CONTACT_LINKS = {
    phone: '6900000000',
    sms: '6900000000',
    email: 'maria@example.com',
    facebook: 'facebook.com/example',
    instagram: 'instagram.com/example',
    tiktok: 'tiktok.com/@example',
};

export const NO_CONTACT_LINKS = { phone: '', sms: '', email: '', facebook: '', instagram: '', tiktok: '' };

export function storyDocument(sections: InvitationSection[], overrides: InvitationDocument['overrides'] = {}): InvitationDocument {
    return { schemaVersion: previewDocument().schemaVersion, themeId: 'story', overrides, sections: sections.map(withoutEffect) };
}

// The whole invitation with one section showing. The others stay in as hidden
// sections, so the section keeps its place, background and labels from the
// full page, and a change to it shows up in its own story only.
export function onlySection(document: InvitationDocument, id: string): InvitationDocument {
    return { ...document, sections: document.sections.map((section) => ({ ...section, visible: section.id === id })) };
}

// The sample's graduates are the feed cover's (KAN-306). An invitation on its own shows them from its Graduates
// section, as one saved before the list moved to the cover.
export function withSampleGraduates(document: InvitationDocument): InvitationDocument {
    const { graduates } = SAMPLE_SECTIONS.feedCover.data;
    return {
        ...document,
        sections: document.sections.map((section) => (section.type === 'graduates' ? { ...section, data: { ...section.data, graduates } } : section)),
    };
}

// The ids of the sections a document shows.
export function shownSectionIds(document: InvitationDocument) {
    return document.sections.filter((section) => section.visible).map((section) => section.id);
}

// Every sample section in one invitation, as InvitationRenderer's
// "Every Section" and "Sample Theme" stories show it.
export const EVERY_SECTION_DOCUMENT = storyDocument(SAMPLE_DOCUMENT.sections);

// A hidden date section sets the invitation's language and the countdown's date.
export function hiddenDate(language: string, data: Partial<SectionOf<'date'>['data']> = {}): SectionOf<'date'> {
    const displayLanguage = language === 'en' ? 'en' : 'el';
    return { ...SAMPLE_SECTIONS.date, visible: false, data: { ...SAMPLE_SECTIONS.date.data, displayLanguage, ...data } };
}

const hiddenBlank = { ...SAMPLE_SECTIONS.blank, id: 's-story-lead', visible: false, elements: [] };

// The invitation's fixed labels in the language picked in the toolbar, which
// SectionStory also gives the invitation.
export function labelsFor(globals: Globals): InvitationLabels {
    return INVITATION_LABELS[globals.locale === 'en' ? 'en' : 'el'];
}

type SectionStoryProps = {
    section: InvitationSection;
    // What comes before the section. By default a hidden section, so every
    // story sits at the same position and shows the same background.
    before?: InvitationSection[];
    theme?: ThemeDesign;
    sendRsvp?: RsvpSender;
    joinUrl?: string;
    rsvp?: InvitationRsvpState;
    // The editor's tools, for a story of what a host sees.
    canvasTools?: CanvasTools;
    // The host's note under a schedule's rows (KAN-326).
    scheduleNote?: ScheduleNoter;
    // Draw it as the host sees it in the editor, with the grey hints of its empty fields for an event of this type
    // (KAN-294). Guests see nothing of a section that holds only its headings.
    hostEventType?: string;
};

// One section drawn by the real renderer. Its fixed labels follow the toolbar's
// language; its host-written texts are sample data and stay as they are.
export function SectionStory({ section, before, theme = STORY_THEME, sendRsvp, joinUrl, rsvp, canvasTools, scheduleNote, hostEventType }: SectionStoryProps) {
    const locale = useLocale();
    const hint = useSectionHinter(hostEventType);
    const lead = before ?? [section.type === 'date' ? hiddenBlank : hiddenDate(locale)];

    return (
        <InvitationRenderer
            document={storyDocument([...lead, section])}
            theme={theme}
            media={storyInvitationMedia}
            sendRsvp={sendRsvp}
            joinUrl={joinUrl}
            rsvp={rsvp}
            canvasTools={canvasTools}
            scheduleNote={scheduleNote}
            hint={hostEventType ? hint : undefined}
        />
    );
}

// What a host sees in the editor: an empty photo shape where a photo can go.
export const HOST_TOOLS: CanvasTools = { photo: () => null };

// A render context for one section, as the host sees it (with its grey hints, in the story's language) or as a guest
// does (none). KAN-294.
export function useStoryHintContext(section: InvitationSection, eventType: string, asHost: boolean): RenderContext {
    const hint = useSectionHinter(eventType);
    return useMemo(() => {
        const ctx = buildRenderContext(storyDocument([section]), STORY_THEME, storyInvitationMedia);
        return asHost ? { ...ctx, hint } : ctx;
    }, [asHost, hint, section]);
}

const noEdit = () => {};

// What a host sees on a contact section: every icon, the empty ones greyed, each opening its popup. Edits go nowhere (KAN-326).
export const CONTACT_EDIT_TOOLS: CanvasTools = {
    contactLink: (target, icon) => (
        <ContactLinkTool target={target} edit={noEdit}>
            {icon}
        </ContactLinkTool>
    ),
};

// What a host sees on a stay or a Places link button: drawn even when empty (greyed), each opening its popup. Edits go nowhere (KAN-326).
export const LINK_EDIT_TOOLS: CanvasTools = {
    linkButton: (target, className) => <LinkButtonTool target={target} edit={noEdit} className={className} />,
};
