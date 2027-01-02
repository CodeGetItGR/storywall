import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storySection } from '@/.storybook/invitation';
import { AccommodationSection } from '@/components/saveMyDate/invitation/sections/info/AccommodationSection';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { LinkButtonTarget } from '@/lib/invitation/linkButtons';
import type { RenderContext } from '@/lib/invitation/render';

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
afterEach(cleanup);

const stay = { id: 'i1', name: 'Hotel', address: '', phone: '', email: '', website: '', mapUrl: '' };
const section = storySection('accommodation', { items: [stay] });
const labels = { website: 'Website', map: 'Map' };
const seen: LinkButtonTarget[] = [];
const linkButton: NonNullable<CanvasTools['linkButton']> = (target, className) => {
    seen.push(target);
    return (
        <button type="button" data-tool={target.kind} className={className}>
            {target.label}
        </button>
    );
};

function renderStays(ctx: Partial<RenderContext>) {
    return render(<AccommodationSection section={section} contrast="base" ctx={{ labels, ...ctx } as RenderContext} />);
}

describe('AccommodationSection link buttons', () => {
    it('gives guests a website button only when there is a website', () => {
        renderStays({});
        expect(screen.queryByText('Website')).toBeNull();
    });

    it('in edit mode hands both buttons to the tool, empty ones included', () => {
        const { container } = renderStays({ canvasTools: { linkButton } });
        expect(container.querySelectorAll('[data-tool="stay"]')).toHaveLength(2);
        expect(seen.map((target) => 'field' in target && target.field)).toEqual(expect.arrayContaining(['website', 'mapUrl']));
    });
});
