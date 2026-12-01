import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useMemo } from 'react';

import { useStoryHintContext } from '@/.storybook/invitation';
import { HintedValue } from '@/components/saveMyDate/invitation/sections/HintedValue';
import { createSection } from '@/lib/invitation/newSection';

type Field = 'faqQuestion' | 'scheduleLabel';

type HintedValueStoryProps = {
    field: Field;
    eventType: string;
    // The host sees the empty field's grey hint; a guest sees nothing.
    asHost: boolean;
};

// One empty field of a new section (KAN-294): a FAQ question or a schedule row's words, in the story's language.
function HintedValueStory({ field, eventType, asHost }: HintedValueStoryProps) {
    const section = useMemo(() => {
        let next = 0;
        return createSection(field === 'faqQuestion' ? 'faq' : 'program', eventType, () => `story-${next++}`);
    }, [eventType, field]);
    const ctx = useStoryHintContext(section, eventType, asHost);
    const itemId = 'items' in section.data ? (section.data.items as { id: string }[])[0].id : '';
    const path = `items.${itemId}.${field === 'faqQuestion' ? 'question' : 'label'}`;

    return (
        <div className="smd-invitation p-6">
            {/* Field */}
            <p>
                <HintedValue section={section} path={path} value="" contrast="normal" ctx={ctx} />
            </p>
        </div>
    );
}

const meta = {
    title: 'SaveMyDate/Text/HintedValue',
    component: HintedValueStory,
    args: { field: 'faqQuestion', eventType: 'WEDDING', asHost: true },
} satisfies Meta<typeof HintedValueStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const HostFaqQuestion: Story = {
    tags: ['visual-mobile-only'],
};

export const HostWeddingScheduleRow: Story = {
    tags: ['visual-mobile-only'],
    args: { field: 'scheduleLabel' },
};

export const HostBaptismScheduleRow: Story = {
    tags: ['visual-mobile-only'],
    args: { field: 'scheduleLabel', eventType: 'BAPTISM' },
};

export const Guest: Story = {
    tags: ['visual-mobile-only'],
    args: { asHost: false },
};
