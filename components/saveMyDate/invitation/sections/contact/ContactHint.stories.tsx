import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useMemo } from 'react';

import { useStoryHintContext } from '@/.storybook/invitation';
import { ContactHint } from '@/components/saveMyDate/invitation/sections/contact/ContactHint';
import { createSection } from '@/lib/invitation/newSection';

type ContactHintStoryProps = {
    // The contact section, or one partner of the couple's.
    couple: boolean;
    // The host sees the phone's grey hint; a guest sees nothing.
    asHost: boolean;
};

// A new contact section with no way to reach anyone filled in yet (KAN-294), in the story's language.
function ContactHintStory({ couple, asHost }: ContactHintStoryProps) {
    const section = useMemo(() => createSection(couple ? 'coupleContact' : 'contact', 'WEDDING', () => 'story-contact'), [couple]);
    const ctx = useStoryHintContext(section, 'WEDDING', asHost);

    return (
        <div className="smd-invitation p-6">
            {/* Hint */}
            {section.type === 'coupleContact' ? (
                <ContactHint section={section} fields={section.data.partnerA} ctx={ctx} path="partnerA.phone" />
            ) : (
                section.type === 'contact' && <ContactHint section={section} fields={section.data} ctx={ctx} />
            )}
        </div>
    );
}

const meta = {
    title: 'SaveMyDate/Text/ContactHint',
    component: ContactHintStory,
    args: { couple: false, asHost: true },
} satisfies Meta<typeof ContactHintStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Host: Story = {
    tags: ['visual-mobile-only'],
};

export const HostCouplePartner: Story = {
    tags: ['visual-mobile-only'],
    args: { couple: true },
};

export const Guest: Story = {
    tags: ['visual-mobile-only'],
    args: { asHost: false },
};
