import { FamilyPhoto } from '@/components/saveMyDate/invitation/sections/family/FamilyPhoto';
import { GraduateCardBody, type GraduateProps } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateName';

// A white card: the photo across its top, then the name, degree and fun facts.
export function PlainGraduate(props: GraduateProps) {
    const { section, graduate, ctx } = props;
    return (
        <div className="grad-card grad-card-surface">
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
