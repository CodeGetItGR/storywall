import { FamilyPhoto } from '@/components/saveMyDate/invitation/sections/family/FamilyPhoto';
import { GraduateCardBody, type GraduateProps } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateName';
import { PlacedStickers } from '@/components/saveMyDate/invitation/sections/family/graduates/PlacedStickers';
import { showsGraduatePhoto, stickerArrangement } from '@/lib/invitation/graduatesStyles';

// The plain card, its photo set in from the edges with die-cut stickers on its corners, arranged by the graduate's
// place in the list.
export function StickerGraduate(props: GraduateProps) {
    const { section, graduate, index, ctx } = props;
    return (
        <div className="grad-card grad-card-surface">
            {/* Photo and stickers */}
            {showsGraduatePhoto(graduate.photo, ctx) && (
                <div className="grad-sticker-photo">
                    <FamilyPhoto
                        photo={graduate.photo}
                        place={graduate.photoPlace}
                        name={graduate.name}
                        sectionId={section.id}
                        path={`graduates.${graduate.id}.photo`}
                        ctx={ctx}
                        className="grad-card-photo"
                    />
                    <PlacedStickers stickers={stickerArrangement(index)} labels={ctx.labels} />
                </div>
            )}
            {/* Texts */}
            <GraduateCardBody {...props} />
        </div>
    );
}
