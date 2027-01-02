import { FamilyPhoto } from '@/components/saveMyDate/invitation/sections/family/FamilyPhoto';
import { GraduationCap } from '@/components/saveMyDate/invitation/sections/family/graduates/decorations/GraduationCap';
import { GraduateCardBody, type GraduateProps } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateName';
import { showsGraduatePhoto } from '@/lib/invitation/graduatesStyles';

// The plain card, with a cap tilted on the photo's top-left corner.
export function CapGraduate(props: GraduateProps) {
    const { section, graduate, ctx } = props;
    return (
        <div className="grad-card grad-card-surface">
            {/* Photo and cap */}
            {showsGraduatePhoto(graduate.photo, ctx) && (
                <div className="grad-cap-photo">
                    <FamilyPhoto
                        photo={graduate.photo}
                        place={graduate.photoPlace}
                        name={graduate.name}
                        sectionId={section.id}
                        path={`graduates.${graduate.id}.photo`}
                        ctx={ctx}
                        className="grad-card-photo"
                    />
                    <GraduationCap labels={ctx.labels} />
                </div>
            )}
            {/* Texts */}
            <GraduateCardBody {...props} />
        </div>
    );
}
