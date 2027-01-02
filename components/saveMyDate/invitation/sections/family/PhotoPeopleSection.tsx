import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import { FamilyDecoration } from '@/components/saveMyDate/invitation/sections/family/FamilyDecoration';
import { FamilyPhoto } from '@/components/saveMyDate/invitation/sections/family/FamilyPhoto';
import { SectionText } from '@/components/saveMyDate/invitation/sections/SectionText';
import { personHasContent, showsText, visibleItems } from '@/lib/invitation/listContent';
import { type RenderContext, resolveImage, type TextContrast } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type PhotoPeopleSectionProps = {
    section: Extract<InvitationSection, { type: 'godparents' | 'weddingSponsors' }>;
    contrast: TextContrast;
    ctx: RenderContext;
};

// Godparents or wedding sponsors: a title and any number of people with photos. A new event's invitation adds the theme's
// drawing, and lists names without photos one under the other, as in the original.
export function PhotoPeopleSection({ section, contrast, ctx }: PhotoPeopleSectionProps) {
    const list =
        section.type === 'godparents'
            ? { titlePath: 'godparentsTitle', title: section.data.godparentsTitle, path: 'godparents', people: section.data.godparents }
            : { titlePath: 'sponsorsTitle', title: section.data.sponsorsTitle, path: 'sponsors', people: section.data.sponsors };

    const people = visibleItems(list.people, personHasContent, ctx);
    const namesOnly = Boolean(ctx.themeLook) && !people.some((person) => resolveImage(person.photo, ctx));
    const drawing = ctx.themeLook && <FamilyDecoration sectionId={section.id} decoration={section.data.decoration} ctx={ctx} />;

    return (
        <div className="section-inner">
            <div className="family-block family-godparents">
                {/* Drawing over the godparents */}
                {section.type === 'godparents' && drawing}
                {/* Title */}
                <SectionText
                    section={section}
                    path={list.titlePath}
                    value={list.title}
                    tag="h3"
                    className="family-title"
                    contrast={contrast}
                    ctx={ctx}
                />
                {/* People */}
                <div className={namesOnly ? 'family-godparents-list family-names-only' : 'family-godparents-list'}>
                    {people.map((person) => (
                        <div key={person.id} className="family-godparent">
                            <FamilyPhoto
                                photo={person.photo}
                                place={person.photoPlace}
                                name={person.name}
                                sectionId={section.id}
                                path={`${list.path}.${person.id}.photo`}
                                ctx={ctx}
                            />
                            {showsText(person.name, ctx) && (
                                <SectionText
                                    section={section}
                                    path={`${list.path}.${person.id}.name`}
                                    value={person.name}
                                    tag="h2"
                                    contrast={contrast}
                                    ctx={ctx}
                                />
                            )}
                        </div>
                    ))}
                </div>
            </div>
            {/* Drawing under the sponsors */}
            {section.type === 'weddingSponsors' && drawing}
            {/* Elements */}
            <InvitationElements elements={section.elements} contrast={contrast} ctx={ctx} />
        </div>
    );
}
