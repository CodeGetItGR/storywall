import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { DressCodeForm } from '@/components/feed/setup/extras/DressCodeForm';
import { useInvitationEditorStore } from '@/hooks/useInvitationEditorStore';
import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import type { InvitationDocument } from '@/lib/invitation/document';
import { readEditableDraft } from '@/lib/invitation/drafts';
import { sampleDraftDto } from '@/lib/invitation/sampleDraft';
import { DRESS_COLORS } from '@/lib/invitationSetup/sectionEdits';
import en from '@/messages/en.json';

afterEach(cleanup);

const copy = en.InvitationEditor;

function withColors(colors: string[]): InvitationDocument {
    const { document } = readEditableDraft(sampleDraftDto());
    return {
        ...document,
        sections: document.sections.map((section) => (section.type === 'dressCode' ? { ...section, data: { ...section.data, colors } } : section)),
    };
}

// The form reads only the invitation's store from the wizard.
function Form({ start }: { start: InvitationDocument }) {
    const draft = useInvitationEditorStore(start);
    return (
        <NextIntlClientProvider locale="en" messages={en}>
            <DressCodeForm wizard={{ draft } as unknown as InvitationSetupWizard} />
        </NextIntlClientProvider>
    );
}

const open = (colors: string[] = []) => render(<Form start={withColors(colors)} />);
const circles = () => screen.getAllByRole('checkbox');
const ticked = () => circles().filter((circle) => circle.getAttribute('aria-checked') === 'true');
const more = () => screen.getByRole('button', { name: copy.moreColors });

async function openMixer() {
    fireEvent.click(more());
    return screen.findByRole('slider', { name: 'Hue' });
}

const done = () => fireEvent.click(screen.getByRole('button', { name: copy.sectionSettings.done }));

describe('DressCodeForm', () => {
    it('adds a mixed colour, ticked, after the ready ones, and takes it off with a tap', async () => {
        open();
        fireEvent.keyDown(await openMixer(), { key: 'ArrowRight', keyCode: 39, which: 39 });
        expect(ticked()).toHaveLength(0);
        done();

        await waitFor(() => expect(ticked()).toHaveLength(1));
        expect(circles()).toHaveLength(DRESS_COLORS.length + 1);
        const mixed = circles().at(-1)!;
        expect(ticked()).toEqual([mixed]);

        fireEvent.click(mixed);
        expect(ticked()).toHaveLength(0);
        expect(circles()).toHaveLength(DRESS_COLORS.length);
    });

    it('makes "+" the twelfth circle, with the host\'s own colours after it', () => {
        open(['#8a6f56']);
        const row = [...screen.getByRole('group').querySelectorAll('button')];
        expect(row[11]).toBe(more());
        expect(row[12]).toHaveAttribute('aria-label', '#8a6f56');
        expect(row[12]).toHaveAttribute('aria-checked', 'true');
        expect(row).toHaveLength(13);
    });

    it('keeps a colour already picked when Done is tapped on it', async () => {
        open(['#a34a4a']);
        await openMixer();
        done();
        expect(ticked().map((circle) => circle.getAttribute('aria-label'))).toEqual(['#a34a4a']);
    });

    it('takes no more than twelve colours', () => {
        open([...DRESS_COLORS, '#123456']);
        expect(more()).toBeDisabled();
    });
});
