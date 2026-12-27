import { readFileSync } from 'node:fs';

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RsvpPart } from '@/components/designs/parts/RsvpPart';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { RsvpSender } from '@/lib/invitation/rsvp';

const labels = INVITATION_LABELS.en;
const DEADLINE = 'Please reply by May 1';

const scrolledTo = vi.fn();
beforeEach(() => {
    scrolledTo.mockClear();
    Element.prototype.scrollIntoView = function scrolled(options) {
        scrolledTo(this, options);
    };
});
afterEach(() => {
    cleanup();
    document.head.replaceChildren();
    delete (Element.prototype as Partial<Element>).scrollIntoView;
});

const draw = (props: Partial<Parameters<typeof RsvpPart>[0]> = {}, still = false) =>
    render(
        <div className={still ? 'dz_still' : undefined}>
            <RsvpPart labels={labels} {...props} />
        </div>,
    );
const fill = () => {
    fireEvent.change(screen.getByLabelText(labels.rsvpName), { target: { value: 'Maria' } });
    fireEvent.change(screen.getByLabelText(labels.rsvpPhone), { target: { value: '6900000000' } });
};
const send = () => act(async () => void fireEvent.click(screen.getByRole('button', { name: labels.rsvpSubmit })));
const thanks = () => screen.queryByRole('img', { name: labels.rsvpThanks });

describe('the reply in a design', () => {
    it('is the form every invitation has, in the design’s colours', () => {
        draw({ sessions: [{ id: 'ceremony', title: 'Ceremony', when: '18:00' }] });
        expect(document.querySelector('.smd-invitation.dz_part form.rsvp-form')).not.toBeNull();
        expect(screen.getByRole('radiogroup', { name: /Ceremony/ })).toBeTruthy();
        expect(screen.queryByText(DEADLINE)).toBeNull();
    });

    it('says by when to reply, until there is a reply', async () => {
        draw({ deadline: DEADLINE });
        const line = screen.getByText(DEADLINE);
        expect(line).toHaveAttribute('data-part', 'message');
        expect(line.compareDocumentPosition(document.querySelector('form')!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        fill();
        await send();
        expect(screen.queryByText(DEADLINE)).toBeNull();
    });

    it('sends the reply and thanks for it', async () => {
        const sender = vi.fn<RsvpSender>().mockResolvedValue({ ok: true });
        draw({ send: sender });
        fill();
        await send();
        expect(sender).toHaveBeenCalledWith(expect.objectContaining({ guestName: 'Maria', attendanceStatus: 'ATTENDING' }));
        expect(thanks()).not.toBeNull();
        expect(document.querySelector('form')).toBeNull();
    });

    it('thanks without a sender too, as on the trial page', async () => {
        draw();
        fill();
        await send();
        expect(thanks()).not.toBeNull();
    });

    // The form is much taller than its thanks, and the button that had the focus is gone.
    it.each([
        ['smooth', false],
        ['auto', true],
    ])('brings the thanks into view and gives it the focus (%s)', async (behavior, still) => {
        draw({}, still);
        expect(scrolledTo).not.toHaveBeenCalled();
        fill();
        await send();
        expect(document.activeElement).toBe(thanks());
        expect(scrolledTo.mock.calls).toEqual([[thanks(), { block: 'center', behavior }]]);
    });

    it('stays where it is when the reply wasn’t saved', async () => {
        draw({ send: vi.fn<RsvpSender>().mockResolvedValue({ ok: false, message: 'No more places' }) });
        fill();
        await send();
        expect(screen.getByRole('status')).toHaveTextContent('No more places');
        expect(thanks()).toBeNull();
        expect(scrolledTo).not.toHaveBeenCalled();
    });
});

// Whichever of the two files comes last on the page.
describe.each([[['invitation.css', 'design.css']], [['design.css', 'invitation.css']]])('with %s', (order) => {
    const FILES: Record<string, string> = {
        'invitation.css': 'components/saveMyDate/invitation/invitation.css',
        'design.css': 'components/designs/design.css',
    };
    const styleOf = (part: string) => getComputedStyle(document.querySelector(`[data-part="${part}"]`)!);
    const addStyles = (text: string) => (document.head.appendChild(document.createElement('style')).textContent = text);

    it('its pieces look as the app’s other parts do in a design', () => {
        order.forEach((name) => addStyles(readFileSync(FILES[name], 'utf8')));
        draw();
        expect(styleOf('field').getPropertyValue('min-height')).toBe('48px');
        expect(styleOf('field').getPropertyValue('border-radius')).toBe('14px');
        expect(styleOf('button').getPropertyValue('min-height')).toBe('48px');
        expect(styleOf('button').getPropertyValue('border-radius')).toBe('999px');
        expect(styleOf('choice').getPropertyValue('border-radius')).toBe('14px');
        expect(styleOf('label').getPropertyValue('font-size')).not.toBe('13px');
    });

    it('and a design’s own rule is stronger', () => {
        order.forEach((name) => addStyles(readFileSync(FILES[name], 'utf8')));
        const own = '.dz_frame-x.dz_frame-x.dz_frame-x';
        addStyles(
            ['label', 'field', 'choice', 'button']
                .map((part) => `${own} [data-part="${part}"]:where(.dz_part *){padding:1px;font-size:31px}`)
                .join(''),
        );
        render(
            <div className="dz_frame-x">
                <RsvpPart labels={labels} />
            </div>,
        );
        for (const part of ['label', 'field', 'choice', 'button'])
            expect([part, styleOf(part).getPropertyValue('padding'), styleOf(part).getPropertyValue('font-size')]).toEqual([part, '1px', '31px']);
    });
});
