import { cleanup, render } from '@testing-library/react';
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
