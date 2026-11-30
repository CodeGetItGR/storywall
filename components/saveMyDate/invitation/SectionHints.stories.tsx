import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useMemo } from 'react';

import { STORY_THEME, storyDocument, storyInvitationMedia } from '@/.storybook/invitation';
import { InvitationRenderer } from '@/components/saveMyDate/invitation/InvitationRenderer';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import { useSectionHinter } from '@/hooks/useSectionHinter';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import type { InvitationSection } from '@/lib/invitation/sections';

const TYPES: NewSectionType[] = ['invitation', 'program', 'contact', 'faq'];

type NewSectionsProps = {
    eventType: string;
    // The host's view has the hints; a guest's never does.
    asHost: boolean;
    // A guest page with one schedule row filled in, so the rest stays hidden around it.
    fillFirstRow?: boolean;
};

// New sections as the host adds them (KAN-294): real headings in the story's language, every field empty.
function NewSections({ eventType, asHost, fillFirstRow = false }: NewSectionsProps) {
    const text = useSectionCopy();
    const hint = useSectionHinter(eventType);
    const document = useMemo(() => {
        let next = 0;
        const newId = () => `story-${next++}`;
        const sections: InvitationSection[] = TYPES.map((type) => createSection(type, eventType, newId, text));
        if (fillFirstRow) {
            return storyDocument(
                sections.map((section) =>
                    section.type === 'program'
                        ? { ...section, data: { ...section.data, items: section.data.items.map((item, index) => (index === 0 ? { ...item, time: '17:00', label: 'Τελετή' } : item)) } }
                        : section,
                ),
            );
        }
        return storyDocument(sections);
    }, [eventType, fillFirstRow, text]);

    return <InvitationRenderer document={document} theme={STORY_THEME} media={storyInvitationMedia} hint={asHost ? hint : undefined} />;
}

const meta = {
    title: 'SaveMyDate/Text/SectionHints',
    component: NewSections,
    parameters: { layout: 'fullscreen' },
    args: { eventType: 'WEDDING', asHost: true },
} satisfies Meta<typeof NewSections>;

export default meta;
type Story = StoryObj<typeof meta>;

export const HostWedding: Story = {};

export const HostBaptism: Story = {
    args: { eventType: 'BAPTISM' },
};

export const HostOtherEvent: Story = {
    args: { eventType: 'BIRTHDAY' },
};

export const GuestSeesOnlyFilledRows: Story = {
    args: { asHost: false, fillFirstRow: true },
};
