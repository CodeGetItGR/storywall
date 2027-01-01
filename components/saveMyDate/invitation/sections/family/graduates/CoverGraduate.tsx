import type { CSSProperties } from 'react';

import { FamilyPhoto } from '@/components/saveMyDate/invitation/sections/family/FamilyPhoto';
import { GraduateFacts } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateFacts';
import { GraduateNameText, type GraduateProps, GraduateText } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateName';
import { PlainGraduate } from '@/components/saveMyDate/invitation/sections/family/graduates/PlainGraduate';
import { coverNameScale, showsGraduatePhoto } from '@/lib/invitation/graduatesStyles';
import { showsText } from '@/lib/invitation/listContent';

// A minimal magazine cover: the photo fills the card, a thin white frame inside its edge, the university at the top,
// and the name, degree and fun facts over a dark gradient at the bottom. Without a photo, the plain card.
export function CoverGraduate(props: GraduateProps) {
    const { section, graduate, ctx } = props;
    if (!showsGraduatePhoto(graduate.photo, ctx)) return <PlainGraduate {...props} />;

    const scale = { '--grad-name-scale': String(coverNameScale(graduate.name)) } as CSSProperties;
    return (
        <div className="grad-card grad-cover" style={scale}>
            {/* Photo */}
            <div className="grad-cover-photo">
                <FamilyPhoto
                    photo={graduate.photo}
                    place={graduate.photoPlace}
                    name={graduate.name}
                    sectionId={section.id}
                    path={`graduates.${graduate.id}.photo`}
                    ctx={ctx}
                />
            </div>
            <span className="grad-cover-frame" aria-hidden="true" />
            {/* University */}
            {showsText(graduate.university, ctx) && <GraduateText tag="small" className="grad-cover-top" value={graduate.university} />}
            {/* Name, degree and fun facts */}
            <div className="grad-cover-bottom">
                <GraduateNameText {...props} />
                {showsText(graduate.degree, ctx) && <GraduateText tag="small" className="grad-cover-degree" value={graduate.degree} />}
                <GraduateFacts graduate={graduate} />
            </div>
        </div>
    );
}
