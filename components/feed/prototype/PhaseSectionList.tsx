'use client';

import { ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { useCallback } from 'react';

import { useFeedSectionName } from '@/hooks/useFeedSectionName';
import type { EventTypeConvention } from '@/lib/api/types';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationSection } from '@/lib/invitation/sections';

// A section's small icon from public/icons: a module block takes its module's.
function sectionIcon(section: InvitationSection): string {
    if (section.type === 'feedModule') return `/icons/modules/${moduleOfBlock(section) ?? 'schedule'}.svg`;
    if (section.type === 'feedRsvp') return '/icons/modules/rsvp.svg';
    if (section.type === 'feedDescription') return '/icons/sections/invitation.svg';
    return `/icons/sections/${section.type}.svg`;
}

type PhaseSectionListProps = {
    sections: readonly InvitationSection[];
    eventType: EventTypeConvention;
    onSelect: (section: InvitationSection) => void;
};

// KAN-320 prototype: every section in the host's order, as the ☰ sheet and the desktop panel list them.
export function PhaseSectionList({ sections, eventType, onSelect }: PhaseSectionListProps) {
    const { blockName } = useFeedSectionName(eventType);

    return (
        <ul className="flex flex-col font-sans">
            {sections.map((section) => (
                <SectionRow key={section.id} section={section} name={blockName(section)} onSelect={onSelect} />
            ))}
        </ul>
    );
}

function SectionRow({ section, name, onSelect }: { section: InvitationSection; name: string; onSelect: (section: InvitationSection) => void }) {
    const select = useCallback(() => onSelect(section), [onSelect, section]);
    return (
        <li>
            <button
                type="button"
                onClick={select}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-ink focus-ring transition-colors hover:bg-surface-muted"
            >
                <Image src={sectionIcon(section)} alt={name} width={26} height={26} className="size-6.5 shrink-0" unoptimized />
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <ChevronRight className="size-4 shrink-0 text-ink-faint" aria-hidden="true" />
            </button>
        </li>
    );
}
