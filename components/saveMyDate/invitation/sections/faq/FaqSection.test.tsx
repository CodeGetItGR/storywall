import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storySection } from '@/.storybook/invitation';
import { FaqSection } from '@/components/saveMyDate/invitation/sections/faq/FaqSection';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationTextProps } from '@/lib/invitation/textEditing';

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

const section = storySection('faq', { title: 'FAQ', items: [{ id: 'q1', question: 'Parking?', answer: 'Yes, free.' }] });
const renderText = (props: InvitationTextProps) => <span data-path={'path' in props.target ? props.target.path : ''}>{props.value}</span>;

function renderFaq(ctx: Partial<RenderContext>) {
    return render(<FaqSection section={section} contrast="base" ctx={ctx as RenderContext} />);
}

describe('FaqSection', () => {
    it('gives guests the open-and-close question', () => {
        renderFaq({});
        expect(screen.getByRole('button', { name: 'Parking?' }).getAttribute('aria-expanded')).toBe('false');
    });

    it('in edit mode shows the question as text and its answer open, both editable', () => {
        const { container } = renderFaq({ renderText });
        expect(screen.queryByRole('button', { name: 'Parking?' })).toBeNull();
        expect(container.querySelector('[data-path="items.q1.question"]')?.textContent).toBe('Parking?');
        expect(container.querySelector('[data-path="items.q1.answer"]')?.textContent).toBe('Yes, free.');
        expect(container.querySelector('.faq-a')?.className).toContain('open');
    });
});
