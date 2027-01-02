import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

import { storySection } from '@/.storybook/invitation';
import { ProgramIconsSection } from '@/components/saveMyDate/invitation/sections/info/ProgramIconsSection';
import { ProgramSection } from '@/components/saveMyDate/invitation/sections/info/ProgramSection';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationTextProps } from '@/lib/invitation/textEditing';
import en from '@/messages/en.json';

afterEach(cleanup);

const renderText = (props: InvitationTextProps) => <span data-path={'path' in props.target ? props.target.path : ''}>{props.value}</span>;
const editing = { renderText } as unknown as RenderContext;
const row = { id: 'p1', time: '18:00', label: 'Ceremony' };

function paths(container: HTMLElement) {
    return [...container.querySelectorAll('[data-path]')].map((node) => node.getAttribute('data-path'));
}

describe('schedule rows in edit mode', () => {
    it('opens time and label for typing', () => {
        const { container } = render(<ProgramSection section={storySection('program', { items: [row] })} contrast="base" ctx={editing} />);
        expect(paths(container)).toEqual(expect.arrayContaining(['items.p1.time', 'items.p1.label']));
    });

    it('opens an icon schedule’s description too', () => {
        const section = storySection('programIcons', { items: [{ ...row, icon: { kind: 'auto' as const }, description: 'At the church' }] });
        const { container } = render(
            <NextIntlClientProvider locale="en" messages={en}>
                <ProgramIconsSection section={section} contrast="base" ctx={editing} />
            </NextIntlClientProvider>,
        );
        expect(paths(container)).toEqual(expect.arrayContaining(['items.p1.time', 'items.p1.label', 'items.p1.description']));
    });
});

// The host's note under the rows (KAN-326): drawn only from the slot the host's views fill.
function Note() {
    return <p data-testid="note">note</p>;
}
const note = () => <Note />;
const iconRow = { ...row, icon: { kind: 'auto' as const }, description: '' };

function renderBoth(ctx: RenderContext) {
    return render(
        <NextIntlClientProvider locale="en" messages={en}>
            <ProgramSection section={storySection('program', { items: [row] })} contrast="base" ctx={ctx} />
            <ProgramIconsSection section={storySection('programIcons', { items: [iconRow] })} contrast="base" ctx={ctx} />
        </NextIntlClientProvider>,
    );
}

describe("the schedule's note", () => {
    it('draws the slot under the rows of both schedules', () => {
        const { container } = renderBoth({ ...editing, scheduleNote: note });
        const notes = screen.getAllByTestId('note');
        expect(notes).toHaveLength(2);
        const timeline = container.querySelector('.program-icons-list');
        expect(timeline && timeline.compareDocumentPosition(notes[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        const label = screen.getAllByText('Ceremony')[0];
        expect(label.compareDocumentPosition(notes[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('draws nothing without one, as for guests', () => {
        renderBoth(editing);
        expect(screen.queryByTestId('note')).toBeNull();
    });
});
