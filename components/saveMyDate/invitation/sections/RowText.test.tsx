import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storySection } from '@/.storybook/invitation';
import { RowText } from '@/components/saveMyDate/invitation/sections/RowText';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationTextProps } from '@/lib/invitation/textEditing';

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

const section = storySection('faq', { items: [{ id: 'q1', question: '', answer: 'Yes' }] });
const guest = {} as RenderContext;
const hint = () => 'A question';
const host = { hint } as unknown as RenderContext;
const drawn: InvitationTextProps[] = [];
const renderText = (props: InvitationTextProps) => {
    drawn.push(props);
    return <span data-testid="editable">{props.value}</span>;
};
const editor = { hint, renderText } as unknown as RenderContext;

describe('RowText', () => {
    it('gives guests the value alone', () => {
        render(<RowText section={section} path="items.q1.answer" value="Yes" ctx={guest} />);
        expect(screen.getByText('Yes').className).toBe('');
    });

    it('shows the host an empty row’s grey hint', () => {
        render(<RowText section={section} path="items.q1.question" value="" ctx={host} />);
        expect(screen.getByText('A question').className).toBe('smd-text-hint');
    });

    it("marks which field a text is in the host's picture alone", () => {
        const { container, rerender } = render(<RowText section={section} path="items.q1.answer" value="Yes" ctx={host} />);
        expect(container.querySelector('[data-text-path="items.q1.answer"]')?.textContent).toBe('Yes');
        rerender(<RowText section={section} path="items.q1.answer" value="Yes" ctx={guest} />);
        expect(container.querySelector('[data-text-path]')).toBeNull();
    });

    it('hands the editor the row as a field with no style of its own', () => {
        render(<RowText section={section} path="items.q1.answer" value="Yes" ctx={editor} />);
        expect(screen.getByTestId('editable')).toBeTruthy();
        expect(drawn.at(-1)).toMatchObject({ target: { kind: 'field', sectionId: section.id, path: 'items.q1.answer' }, style: {}, className: '' });
    });
});
