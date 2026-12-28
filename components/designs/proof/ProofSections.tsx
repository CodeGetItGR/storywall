import type { ReactNode } from 'react';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import { GiftDetailsPart } from '@/components/designs/parts/GiftDetailsPart';
import { MapPart } from '@/components/designs/parts/MapPart';
import type { DesignParts } from '@/components/designs/parts/parts';
import { RsvpLinkPart } from '@/components/designs/parts/RsvpLinkPart';
import { RsvpPart } from '@/components/designs/parts/RsvpPart';
import { ScrollButtons } from '@/components/designs/parts/ScrollButtons';
import { playpenSans } from '@/components/designs/playpenFont';
import { CountdownSheet, type SheetProps } from '@/components/designs/proof/CountdownSheet';
import { GameSheet } from '@/components/designs/proof/GameSheet';
import type { DrawnProof } from '@/components/designs/proof/loadProofDesign';
import type { ProofEvent } from '@/components/designs/proof/proofEvent';
import { ScheduleSheet } from '@/components/designs/proof/ScheduleSheet';
import { WishesSheet } from '@/components/designs/proof/WishesSheet';
import { type AppDesignWords, useDesignWords } from '@/hooks/useDesignWords';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import { useEditableRenderContext } from '@/hooks/useEditableRenderContext';
import { DESIGN_SECTIONS, type DesignSectionName } from '@/lib/designs/contract';
import type { DesignWords } from '@/lib/designs/format';
import { coverValues } from '@/lib/designs/values/cover';
import { type PeopleSection, peopleValues } from '@/lib/designs/values/people';
import { photosValues } from '@/lib/designs/values/photos';
import { placesValues } from '@/lib/designs/values/places';
import type { DesignedSection, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { InvitationDocument } from '@/lib/invitation/document';
import { eventPlaces } from '@/lib/invitation/eventPlaces';
import { galleryPhotoAlt } from '@/lib/invitation/gallery';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { GALLERY_MAX_PHOTOS } from '@/lib/invitation/photoSlots';
import type { RenderContext } from '@/lib/invitation/render';
import { rsvpSessionChoices } from '@/lib/invitation/rsvpSessions';
import { rsvpDeadlineLine } from '@/lib/invitationRsvp';

type Shown = {
    // The design's own words for the section.
    words: Record<string, DesignWords>;
    // The app's.
    app: AppDesignWords;
    lang: 'el' | 'en';
    event: ProofEvent;
    document: InvitationDocument;
    editing: boolean;
};
// What one section gets from the event: what stands in its places, what the app draws in it, and the saved section
// when a host can type in it.
type Filling = { values: DesignValues; parts?: DesignParts; section?: DesignedSection };

const family =
    (type: PeopleSection['type']) =>
    ({ words, lang, document, editing }: Shown): Filling | undefined => {
        const section = document.sections.find((one): one is PeopleSection => one.type === type);
        return section && { values: peopleValues(section, words, lang, editing), section };
    };

// A card for each place, with a map button where there is a map.
function whereabouts({ words, lang, event }: Shown): Filling | undefined {
    const places = eventPlaces(event);
    if (!places.length) return undefined;
    const map: DesignParts['map'] = (item) => {
        const place = places.find(({ key }) => key === item?.id);
        return place?.mapUrl ? <MapPart href={place.mapUrl} label={INVITATION_LABELS[lang].map} place={place.name || place.address} /> : null;
    };
    return { values: placesValues(places, words, lang), parts: { map } };
}

// The hosts' photos, counted among those that show, with buttons for whoever has no finger to pull them with.
function album({ words, app, lang, event: { photos } }: Shown): Filling | undefined {
    if (!photos.length) return undefined;
    const shown = photos
        .slice(0, GALLERY_MAX_PHOTOS)
        .map((photo, index, { length }) => ({ ...photo, alt: galleryPhotoAlt(index + 1, length, INVITATION_LABELS[lang]) }));
    const buttons = () => <ScrollButtons previous={app.previous} next={app.next} />;
    return { values: photosValues(shown, words, lang), parts: { 'scroll-buttons': buttons } };
}

// Where to send a gift, for hosts who gave an account.
function present({ words, lang, event: { gift } }: Shown): Filling | undefined {
    if (!gift.iban.trim()) return undefined;
    const details = () => <GiftDetailsPart {...gift} labels={INVITATION_LABELS[lang]} />;
    return { values: { texts: ownTexts(words, lang), items: [] }, parts: { 'gift-details': details } };
}

// The reply every invitation has. It gets nothing to send with, so it thanks and saves nothing.
function answer({ words, lang, event }: Shown): Filling {
    const deadline = rsvpDeadlineLine(event.rsvp?.deadline, event.timezone, lang);
    const rsvp = () => <RsvpPart labels={INVITATION_LABELS[lang]} sessions={rsvpSessionChoices(event, lang)} deadline={deadline} />;
    return { values: { texts: ownTexts(words, lang), items: [] }, parts: { rsvp } };
}

// What each section of the trial gets.
const FILLINGS: Partial<Record<DesignSectionName, (shown: Shown) => Filling | undefined>> = {
    cover: ({ words, app, lang, event }) => ({
        values: coverValues({ ...event, timeZone: event.timezone, place: event.location.name }, words, lang),
        parts: { 'rsvp-link': () => <RsvpLinkPart label={app.reply} /> },
    }),
    invitation: ({ words, lang, event }) => ({ values: { texts: { ...ownTexts(words, lang), text: { shown: event.poem } }, items: [] } }),
    parents: family('parentsPhoto'),
    godparents: family('godparents'),
    places: whereabouts,
    photos: album,
    gift: present,
    rsvp: answer,
};

// The sections that change by themselves while the page is open. Each is a component with a state of its own.
const SHEETS: Partial<Record<DesignSectionName, (props: SheetProps) => ReactNode>> = {
    countdown: CountdownSheet,
    schedule: ScheduleSheet,
    game: GameSheet,
    wishes: WishesSheet,
};

type ProofSectionsProps = {
    design: DrawnProof;
    event: ProofEvent;
    document: InvitationDocument;
    ctx: RenderContext;
    lang: 'el' | 'en';
    editing: boolean;
    still: boolean;
    // The guest hasn't opened the curtain yet.
    waiting?: boolean;
    // Only these, for a story of one part of the page.
    only?: readonly DesignSectionName[];
};

// The event's sections, in the designer's order.
export function ProofSections({ design, event, document, ctx: plain, lang, editing, still, waiting, only = DESIGN_SECTIONS }: ProofSectionsProps) {
    const app = useDesignWords();
    const ctx = useEditableRenderContext(plain);
    const { pack, urls } = useDrawnVersion(design.pack!, design.urls);
    const { title, body } = design.fonts ?? { title: playpenSans.style.fontFamily, body: playpenSans.style.fontFamily };
    return (
        <DesignRoot pack={pack} urls={urls} lang={lang} titleFont={title} bodyFont={body} still={still} editing={editing} waiting={waiting}>
            {DESIGN_SECTIONS.filter((name) => only.includes(name)).map((name) => {
                const words = pack.texts[name] ?? {};
                const drawing = { pack, urls, name, lang, ctx };
                const Sheet = SHEETS[name];
                if (Sheet) return <Sheet key={name} id={name} words={words} event={event} editing={editing} still={still} {...drawing} />;
                const filling = FILLINGS[name]?.({ words, app, lang, event, document, editing });
                if (!filling) return null;
                const id = filling.section?.id ?? name;
                return <DesignSection key={id} id={id} {...drawing} {...filling} />;
            })}
        </DesignRoot>
    );
}
