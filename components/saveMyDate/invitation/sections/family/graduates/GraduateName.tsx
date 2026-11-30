import type { ElementType } from 'react';

import { GraduateFacts } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateFacts';
import { showsText } from '@/lib/invitation/listContent';
import type { RenderContext } from '@/lib/invitation/render';
import type { Graduate, InvitationSection } from '@/lib/invitation/sections';

export type GraduatesBlock = Extract<InvitationSection, { type: 'graduates' }>;
export type { Graduate };

export type GraduateProps = {
    section: GraduatesBlock;
    graduate: Graduate;
    // The graduate's place in the list, from 0.
    index: number;
    // The cards' read-only context (graduateCardContext).
    ctx: RenderContext;
};

// A text of a card: the tag and classes SectionText draws, read-only, since the list is edited on the top and in the
// cover's settings (KAN-306). Its look comes from the style's defaults.
export function GraduateText({ tag: Tag, className, value }: { tag: ElementType; className?: string; value: string }) {
    return <Tag className={['text-block', className].filter(Boolean).join(' ')}>{value}</Tag>;
}

// A graduate's name.
export function GraduateNameText({ graduate, ctx }: GraduateProps) {
    if (!showsText(graduate.name, ctx)) return null;
    return <GraduateText tag="h2" value={graduate.name} />;
}

// A graduate's degree and university, on one line.
export function GraduateDetails({ graduate, ctx }: GraduateProps) {
    const degree = showsText(graduate.degree, ctx);
    const university = showsText(graduate.university, ctx);
    if (!degree && !university) return null;
    return (
        <p className="grad-joined-detail">
            {degree && <GraduateText tag="span" value={graduate.degree} />}
            {degree && university && <span aria-hidden="true"> · </span>}
            {university && <GraduateText tag="span" value={graduate.university} />}
        </p>
    );
}

// Under a card's photo: the name, the degree and university, and the fun facts.
export function GraduateCardBody(props: GraduateProps) {
    return (
        <div className="grad-card-body">
            {/* Name */}
            <GraduateNameText {...props} />
            {/* Degree and university */}
            <GraduateDetails {...props} />
            {/* Fun facts */}
            <GraduateFacts graduate={props.graduate} />
        </div>
    );
}
