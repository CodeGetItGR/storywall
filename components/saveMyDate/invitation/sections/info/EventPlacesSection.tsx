import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';

import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import { LinkButton } from '@/components/saveMyDate/invitation/sections/info/LinkButton';
import { SectionText } from '@/components/saveMyDate/invitation/sections/SectionText';
import { ThemeArtImage } from '@/components/saveMyDate/invitation/sections/ThemeArtImage';
import type { EventPlace } from '@/lib/invitation/eventPlaces';
import { artAnimationClass, artImageStyle, type RenderContext, type TextContrast } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type LocationsSection = Extract<InvitationSection, { type: 'locations' }>;

type EventPlacesSectionProps = {
    section: LocationsSection;
    places: readonly EventPlace[];
    contrast: TextContrast;
    ctx: RenderContext;
};

// One place takes the whole width; more sit two in a row on wider screens.
const ONE_COLUMN: CSSProperties = { gridTemplateColumns: 'minmax(0, 1fr)' };

// The place pictures' size, as the invitation's own Places draws them.
const ICON_BASE = 110;

// The section's own text styles for a place: the original's reception has its own, the rest share the ceremony's.
const CEREMONY_PATHS = { name: 'ceremony', address: 'ceremonyAddress' };
const RECEPTION_PATHS = { name: 'reception', address: 'receptionAddress' };

// The feed's Places (KAN-293): each place of the event's sessions once, from the event, never typed here. The
// sessions held there sit above, then the place, its address and the theme's map button. The texts take the
// section's own styles: the note's for the sessions, the first place's for the rest.
// A new wedding's or baptism's invitation draws them as the original does: the place's picture says what is held there,
// so no sessions, and a sentence under the ceremony's place when the reception is there too.
export function EventPlacesSection({ section, places, contrast, ctx }: EventPlacesSectionProps) {
    const t = useTranslations('SectionStart.hints');
    // The event's values read as plain text, even in edit mode.
    const plain: RenderContext = { ...ctx, renderText: undefined };
    const text = { section, contrast, ctx: plain };

    return (
        <div className="section-inner">
            {/* Places */}
            <div className="location-grid" style={places.length === 1 ? ONE_COLUMN : undefined}>
                {places.map((place) => {
                    const asOriginal = Boolean(ctx.themeLook && place.art && !place.namesSessions);
                    const paths = asOriginal && place.art === 'reception' ? RECEPTION_PATHS : CEREMONY_PATHS;
                    return (
                        <div key={place.key} className="location-item">
                            {/* Picture */}
                            <PlaceArt place={place} ctx={ctx} />

                            {/* Sessions */}
                            {!asOriginal && place.sessions.length > 0 && (
                                <SectionText {...text} path="note" value={place.sessions.join(' · ')} tag="p" />
                            )}

                            {/* Place */}
                            {place.name && <SectionText {...text} path={paths.name} value={place.name} tag="h3" />}
                            {place.address && <SectionText {...text} path={paths.address} value={place.address} tag="p" />}

                            {/* Map */}
                            <div className="location-map-row">
                                <LinkButton
                                    target={{ kind: 'eventPlace', source: place.source, otherSession: place.otherSession, label: ctx.labels.map }}
                                    href={place.mapUrl}
                                    className="theme-btn"
                                    ctx={ctx}
                                />
                            </div>
                        </div>
                    );
                })}

                {/* Reception at the same place */}
                {ctx.themeLook && places.some((place) => place.withReception) && (
                    <div className="location-note">
                        <SectionText {...text} path="note" value={t('receptionNote')} tag="p" className="text-balance" />
                    </div>
                )}
            </div>

            {/* Elements */}
            <InvitationElements elements={section.elements} contrast={contrast} ctx={ctx} />
        </div>
    );
}

// The theme's picture for the place (weddings and baptisms: ceremony, welcome or reception), when the theme has one.
function PlaceArt({ place, ctx }: { place: EventPlace; ctx: RenderContext }) {
    const t = useTranslations('InvitationRenderer');
    const art = place.art ? ctx.theme.art[`${place.art}Icon`] : undefined;
    const src = art && ctx.media(art.image.mediaId);
    if (!art || !src) return null;
    return (
        <div className="wedart-asset-wrap">
            <ThemeArtImage
                className={['icon', artAnimationClass(art.animation)].filter(Boolean).join(' ')}
                src={src}
                alt={place.name || t('imageAlt')}
                style={artImageStyle(ICON_BASE, art.scale, true)}
            />
        </div>
    );
}
