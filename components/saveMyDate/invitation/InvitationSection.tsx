import type { ReactNode } from 'react';

import { SectionEffectLayer } from '@/components/saveMyDate/invitation/effects/SectionEffectLayer';
import { SectionTransition } from '@/components/saveMyDate/invitation/effects/SectionTransition';
import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import { PhotoTextTint } from '@/components/saveMyDate/invitation/PhotoTextTint';
import { ContactSection } from '@/components/saveMyDate/invitation/sections/contact/ContactSection';
import { CoupleContactSection } from '@/components/saveMyDate/invitation/sections/contact/CoupleContactSection';
import { CountdownSection } from '@/components/saveMyDate/invitation/sections/countdown/CountdownSection';
import { CoupleProfilesSection } from '@/components/saveMyDate/invitation/sections/couple/CoupleProfilesSection';
import { CoupleProfilesSimpleSection } from '@/components/saveMyDate/invitation/sections/couple/CoupleProfilesSimpleSection';
import { OurStoryProposalSection } from '@/components/saveMyDate/invitation/sections/couple/OurStoryProposalSection';
import { WeddingSponsorsSimpleSection } from '@/components/saveMyDate/invitation/sections/couple/WeddingSponsorsSimpleSection';
import { CoupleNamesSection } from '@/components/saveMyDate/invitation/sections/CoupleNamesSection';
import { CustomSection } from '@/components/saveMyDate/invitation/sections/CustomSection';
import { DateSection } from '@/components/saveMyDate/invitation/sections/date/DateSection';
import { DressCodeSection } from '@/components/saveMyDate/invitation/sections/DressCodeSection';
import { BabySection } from '@/components/saveMyDate/invitation/sections/family/BabySection';
import { GraduatesSection } from '@/components/saveMyDate/invitation/sections/family/GraduatesSection';
import { ParentsPhotoSection } from '@/components/saveMyDate/invitation/sections/family/ParentsPhotoSection';
import { ParentsSection } from '@/components/saveMyDate/invitation/sections/family/ParentsSection';
import { ParentsSimpleSection } from '@/components/saveMyDate/invitation/sections/family/ParentsSimpleSection';
import { PhotoPeopleSection } from '@/components/saveMyDate/invitation/sections/family/PhotoPeopleSection';
import { FaqSection } from '@/components/saveMyDate/invitation/sections/faq/FaqSection';
import { FooterSection } from '@/components/saveMyDate/invitation/sections/FooterSection';
import { AccommodationSection } from '@/components/saveMyDate/invitation/sections/info/AccommodationSection';
import { EventPlacesSection } from '@/components/saveMyDate/invitation/sections/info/EventPlacesSection';
import { GiftSection } from '@/components/saveMyDate/invitation/sections/info/GiftSection';
import { LocationsSection } from '@/components/saveMyDate/invitation/sections/info/LocationsSection';
import { ProgramIconsSection } from '@/components/saveMyDate/invitation/sections/info/ProgramIconsSection';
import { ProgramSection } from '@/components/saveMyDate/invitation/sections/info/ProgramSection';
import { RsvpSection } from '@/components/saveMyDate/invitation/sections/info/RsvpSection';
import { InvitationTextSection } from '@/components/saveMyDate/invitation/sections/InvitationTextSection';
import { GallerySection } from '@/components/saveMyDate/invitation/sections/media/GallerySection';
import { PhotoSection } from '@/components/saveMyDate/invitation/sections/media/PhotoSection';
import { TopSection } from '@/components/saveMyDate/invitation/sections/TopSection';
import { isEmptyForGuests } from '@/lib/invitation/gallery';
import { type RenderContext, sectionPhotoTint, sectionShell, sectionTextCtx, type TextContrast } from '@/lib/invitation/render';
import type { InvitationSection as Section, SectionType } from '@/lib/invitation/sections';

type InvitationSectionProps = {
    section: Section;
    // Position among all sections, hidden ones included.
    index: number;
    ctx: RenderContext;
    // The line the feed's invitation closes with, on its last section.
    endLine?: ReactNode;
};

// Section types not listed here are not built yet and render nothing.
const BUILT_SECTION_TYPES: ReadonlySet<SectionType> = new Set([
    'top',
    'blank',
    'photoFrame',
    'invitation',
    'coupleNames',
    'date',
    'countdown',
    'faq',
    'dressCode',
    'contact',
    'coupleContact',
    'footer',
    'baby',
    'parents',
    'parentsSimple',
    'parentsPhoto',
    'godparents',
    'weddingSponsors',
    'weddingSponsorsSimple',
    'graduates',
    'coupleProfiles',
    'coupleProfilesSimple',
    'ourStoryProposal',
    'program',
    'programIcons',
    'locations',
    'accommodation',
    'gift',
    'rsvp',
    'photo',
    'gallery',
]);

export function InvitationSection({ section, index, ctx, endLine }: InvitationSectionProps) {
    if (!BUILT_SECTION_TYPES.has(section.type) || isEmptyForGuests(section, ctx)) return null;
    const shell = sectionShell(section, index, ctx);
    const photoTint = sectionPhotoTint(section, index, ctx);

    return (
        <section className={shell.className} style={shell.style} data-section-id={section.id}>
            {/* Background effect */}
            {shell.effect && <SectionEffectLayer effect={shell.effect} backgroundStyle={shell.effectBackground.style} hasThemeImage={shell.effectBackground.hasThemeImage} />}

            {/* Photo tint */}
            {photoTint && <PhotoTextTint {...photoTint} />}

            {/* Content */}
            <SectionContent section={section} contrast={shell.contrast} ctx={sectionTextCtx(section, index, ctx)} />

            {/* Closing line */}
            {endLine && <div className="section-end-line">{endLine}</div>}

            {/* Transition art */}
            {shell.transition && <SectionTransition art={shell.transition} />}
        </section>
    );
}

type SectionContentProps = { section: Section; contrast: TextContrast; ctx: RenderContext };

function SectionContent({ section, contrast, ctx }: SectionContentProps) {
    switch (section.type) {
        case 'top':
            return <TopSection section={section} contrast={contrast} ctx={ctx} />;
        case 'blank':
            return <CustomSection section={section} contrast={contrast} ctx={ctx} />;
        case 'invitation':
            return <InvitationTextSection section={section} contrast={contrast} ctx={ctx} />;
        case 'coupleNames':
            return <CoupleNamesSection section={section} contrast={contrast} ctx={ctx} />;
        case 'date':
            return <DateSection section={section} contrast={contrast} ctx={ctx} />;
        case 'countdown':
            return <CountdownSection section={section} contrast={contrast} ctx={ctx} />;
        case 'faq':
            return <FaqSection section={section} contrast={contrast} ctx={ctx} />;
        case 'dressCode':
            return <DressCodeSection section={section} contrast={contrast} ctx={ctx} />;
        case 'contact':
            return <ContactSection section={section} contrast={contrast} ctx={ctx} />;
        case 'coupleContact':
            return <CoupleContactSection section={section} contrast={contrast} ctx={ctx} />;
        case 'footer':
            return <FooterSection section={section} contrast={contrast} ctx={ctx} />;
        case 'baby':
            return <BabySection section={section} contrast={contrast} ctx={ctx} />;
        case 'parents':
            return <ParentsSection section={section} contrast={contrast} ctx={ctx} />;
        case 'parentsSimple':
            return <ParentsSimpleSection section={section} contrast={contrast} ctx={ctx} />;
        case 'parentsPhoto':
            return <ParentsPhotoSection section={section} contrast={contrast} ctx={ctx} />;
        case 'godparents':
        case 'weddingSponsors':
            return <PhotoPeopleSection section={section} contrast={contrast} ctx={ctx} />;
        case 'weddingSponsorsSimple':
            return <WeddingSponsorsSimpleSection section={section} contrast={contrast} ctx={ctx} />;
        case 'graduates':
            return <GraduatesSection section={section} contrast={contrast} ctx={ctx} />;
        case 'coupleProfiles':
            return <CoupleProfilesSection section={section} contrast={contrast} ctx={ctx} />;
        case 'coupleProfilesSimple':
            return <CoupleProfilesSimpleSection section={section} contrast={contrast} ctx={ctx} />;
        case 'ourStoryProposal':
            return <OurStoryProposalSection section={section} contrast={contrast} ctx={ctx} />;
        case 'program':
            return <ProgramSection section={section} contrast={contrast} ctx={ctx} />;
        case 'programIcons':
            return <ProgramIconsSection section={section} contrast={contrast} ctx={ctx} />;
        case 'locations':
            // On the feed, the event's own places (KAN-293).
            return ctx.eventDetails ? (
                <EventPlacesSection section={section} places={ctx.eventDetails.places} contrast={contrast} ctx={ctx} />
            ) : (
                <LocationsSection section={section} contrast={contrast} ctx={ctx} />
            );
        case 'accommodation':
            return <AccommodationSection section={section} contrast={contrast} ctx={ctx} />;
        case 'gift':
            return <GiftSection section={section} contrast={contrast} ctx={ctx} />;
        case 'rsvp':
            return <RsvpSection section={section} contrast={contrast} ctx={ctx} />;
        case 'photo':
            return <PhotoSection section={section} contrast={contrast} ctx={ctx} />;
        case 'gallery':
            return <GallerySection section={section} contrast={contrast} ctx={ctx} />;
        case 'photoFrame':
            return (
                <div className="section-inner">
                    <InvitationElements elements={section.elements} contrast={contrast} ctx={ctx} />
                </div>
            );
        default:
            return null;
    }
}
