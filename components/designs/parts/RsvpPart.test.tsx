import { readFileSync } from 'node:fs';

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import { RsvpPart } from '@/components/designs/parts/RsvpPart';
import { contrastRatio } from '@/lib/contrast';
import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { guideFiles, measure } from '@/lib/designs/compile/testDesign';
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
const fill = (phone = '6900000000') => {
    fireEvent.change(screen.getByLabelText(labels.rsvpName), { target: { value: 'Maria' } });
    fireEvent.change(screen.getByLabelText(labels.rsvpPhone), { target: { value: phone } });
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

    // A design has one colour for all of it, so all of it stands on the same background.
    it('says everything in one box: by when, what is missing and the thanks', async () => {
        draw({ deadline: DEADLINE });
        const [box, ...others] = document.querySelectorAll('[data-part="form"]');
        expect(others).toEqual([]);
        const said = () => [...box.querySelectorAll('[data-part="message"]')].map((one) => one.textContent);
        fill('12');
        await send();
        expect(said()).toEqual([DEADLINE, labels.rsvpPhoneInvalid]);
        fill();
        await send();
        expect(said()).toEqual([labels.rsvpThanks]);
        expect(document.querySelectorAll('[data-part="message"]')).toHaveLength(1);
        expect(box.isConnected).toBe(true);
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

    // The form is much taller than its thanks, and the button that had the focus is gone. What the design has above them
    // is seen as well: they come in at the bottom.
    it.each([
        ['smooth', false],
        ['auto', true],
    ])('brings the thanks into view and gives it the focus (%s)', async (behavior, still) => {
        draw({}, still);
        expect(scrolledTo).not.toHaveBeenCalled();
        fill();
        await send();
        expect(document.activeElement).toBe(thanks());
        expect(scrolledTo.mock.calls).toEqual([[thanks(), { block: 'end', behavior }]]);
    });

    // The answer to a reply can come late, and the guest has gone on to something else.
    describe('with an answer that comes late', () => {
        const sendSlowly = async () => {
            let save = () => {};
            draw({ send: () => new Promise((resolve) => (save = () => resolve({ ok: true }))) });
            fill();
            await send();
            return () => act(async () => save());
        };
        const box = () => document.querySelector('[data-part="form"]')!;

        // At the button, under a form taller than the screen: the thanks come in far above.
        it('takes along a guest who waited for it', async () => {
            const save = await sendSlowly();
            box().getBoundingClientRect = () => ({ top: -600, bottom: document.querySelector('form') ? 700 : -300 }) as DOMRect;
            await save();
            expect(document.activeElement).toBe(thanks());
            expect(scrolledTo).toHaveBeenCalledTimes(1);
        });

        it('leaves a guest who writes something else', async () => {
            const save = await sendSlowly();
            const wish = document.body.appendChild(document.createElement('textarea'));
            wish.focus();
            await save();
            expect(thanks()).not.toBeNull();
            expect(document.activeElement).toBe(wish);
            expect(scrolledTo).not.toHaveBeenCalled();
            wish.remove();
        });

        it.each([
            ['up', 900, 1500],
            ['down', -800, -200],
        ])('leaves a guest who has scrolled %s, away from it', async (_, top, bottom) => {
            const save = await sendSlowly();
            box().getBoundingClientRect = () => ({ top, bottom }) as DOMRect;
            await save();
            expect(thanks()).not.toBeNull();
            expect(document.activeElement).toBe(document.body);
            expect(scrolledTo).not.toHaveBeenCalled();
        });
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
    beforeEach(() => order.forEach((name) => addStyles(readFileSync(FILES[name], 'utf8'))));
    const own = '.dz_frame-x.dz_frame-x.dz_frame-x';

    it('its pieces look as the app’s other parts do in a design', () => {
        draw();
        expect(styleOf('field').getPropertyValue('min-height')).toBe('48px');
        expect(styleOf('field').getPropertyValue('border-radius')).toBe('14px');
        expect(styleOf('button').getPropertyValue('min-height')).toBe('48px');
        expect(styleOf('button').getPropertyValue('border-radius')).toBe('999px');
        expect(styleOf('choice').getPropertyValue('border-radius')).toBe('14px');
        expect(styleOf('label').getPropertyValue('font-size')).not.toBe('13px');
    });

    // A design may give the chosen one another background and nothing else.
    it('the chosen answer has the dark words of the other', () => {
        draw();
        const [yes, no] = [...document.querySelectorAll('[data-part="choice"]')].map((one) => [
            one.hasAttribute('data-selected'),
            getComputedStyle(one).color,
        ]);
        expect([yes, no]).toEqual([
            [true, 'rgb(34, 34, 34)'],
            [false, 'rgb(34, 34, 34)'],
        ]);
    });

    it('and a design’s own rule is stronger', () => {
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

    // Such as white words on a dark one.
    it('everything written on the form’s box takes the box’s colour', async () => {
        addStyles(`${own} [data-part="form"]:where(.dz_part *){color:rgb(1, 2, 3)}`);
        render(
            <div className="dz_frame-x">
                <RsvpPart labels={labels} deadline={DEADLINE} sessions={[{ id: 'ceremony', title: 'Ceremony', when: '18:00' }]} />
            </div>,
        );
        fill('12');
        await send();
        const written = [
            DEADLINE,
            labels.rsvpName,
            labels.rsvpSessionsTitle,
            labels.rsvpSessionsRequired,
            'Ceremony',
            '18:00',
            labels.rsvpPhoneInvalid,
        ];
        expect(written.map((text) => [text, getComputedStyle(screen.getByText(text)).color])).toEqual(written.map((text) => [text, 'rgb(1, 2, 3)']));
    });

    it('and can be read on the background it has in the guide’s own small design', async () => {
        class QuietObserver {
            observe() {}
            unobserve() {}
            disconnect() {}
        }
        vi.stubGlobal('IntersectionObserver', QuietObserver);
        vi.stubGlobal('ResizeObserver', QuietObserver);
        const { pack } = await compileDesign(guideFiles(), { measure });
        render(
            <DesignRoot pack={pack!} urls={{}} lang="el" titleFont="Georgia" bodyFont="Georgia" still editing={false}>
                <DesignSection
                    pack={pack!}
                    urls={{}}
                    name="rsvp"
                    id="rsvp"
                    values={{ texts: {}, items: [] }}
                    parts={{ rsvp: () => <RsvpPart labels={labels} /> }}
                    lang="en"
                    ctx={{}}
                />
            </DesignRoot>,
        );
        // jsdom leaves a background with a var() out, so the guide's own sun stands for it.
        const chosen = pack!.rules.filter(({ selector }) => selector.includes('[data-selected]'));
        expect(chosen.flatMap(({ style }) => style)).toContainEqual(['background', 'var(--my-sun)']);
        expect(pack!.rules.flatMap(({ style }) => style)).toContainEqual(['--my-sun', '#ffd257']);
        const { color } = getComputedStyle(document.querySelector('[data-part="choice"][data-selected]')!);
        expect(color).toMatch(/^rgb/);
        const hex = `#${color
            .match(/\d+/g)!
            .map((one) => Number(one).toString(16).padStart(2, '0'))
            .join('')}`;
        expect(contrastRatio(hex, '#ffd257')).toBeGreaterThanOrEqual(4.5);
    });
});
