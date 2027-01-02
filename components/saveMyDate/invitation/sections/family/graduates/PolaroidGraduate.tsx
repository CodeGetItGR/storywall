import { FamilyPhoto } from '@/components/saveMyDate/invitation/sections/family/FamilyPhoto';
import { PolaroidTape } from '@/components/saveMyDate/invitation/sections/family/graduates/decorations/PolaroidTape';
import { GraduateCardBody, type GraduateProps } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateName';
import { PlainGraduate } from '@/components/saveMyDate/invitation/sections/family/graduates/PlainGraduate';
import { showsGraduatePhoto } from '@/lib/invitation/graduatesStyles';

// The card is a taped polaroid: a square photo, and the name, degree and fun facts in its wide bottom margin.
// Without a photo, the plain card.
export function PolaroidGraduate(props: GraduateProps) {
    const { section, graduate, ctx } = props;
    if (!showsGraduatePhoto(graduate.photo, ctx)) return <PlainGraduate {...props} />;
    return (
        <div className="grad-card grad-polaroid">
            {/* Tape */}
            <PolaroidTape labels={ctx.labels} />
            {/* Photo */}
            <FamilyPhoto
                photo={graduate.photo}
                place={graduate.photoPlace}
                name={graduate.name}
                sectionId={section.id}
                path={`graduates.${graduate.id}.photo`}
                ctx={ctx}
                className="grad-card-photo"
            />
            {/* Texts */}
            <GraduateCardBody {...props} />
        </div>
    );
}
