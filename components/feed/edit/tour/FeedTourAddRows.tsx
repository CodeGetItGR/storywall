'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { EditorTourToolRow } from '@/components/saveMyDate/editor/tour/EditorTourToolRow';
import { addedElementIcon, type AddedElementKind } from '@/lib/invitation/addedElements';

const LABEL_KEYS = { spacer: 'sections.addSpacer', link: 'sections.addLink' } as const;

// The feed tour's Add a section step (KAN-343): what the + sheet offers besides sections, with the sheet's own icons
// and names. The row already says the name, so the icon's alt isn't read twice.
export function FeedTourAddRows({ kinds }: { kinds: readonly AddedElementKind[] }) {
    const t = useTranslations('InvitationEditor');
    if (kinds.length === 0) return null;

    return (
        <ul className="mt-3 border-t border-[#eceef1]">
            {kinds.map((kind) => (
                <EditorTourToolRow
                    key={kind}
                    icon={
                        <span aria-hidden="true">
                            <Image src={addedElementIcon(kind)} alt={t(LABEL_KEYS[kind])} width={20} height={20} className="h-5 w-5" unoptimized />
                        </span>
                    }
                    label={t(LABEL_KEYS[kind])}
                />
            ))}
        </ul>
    );
}
