import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import { RsvpPart } from '@/components/designs/parts/RsvpPart';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import type { DesignPack } from '@/lib/designs/format';
import { play } from '@/lib/designs/runtime/play';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { RsvpSender } from '@/lib/invitation/rsvp';
import type { RsvpSessionChoice } from '@/lib/invitation/rsvpSessions';

// What a design's reply section does once a guest has replied, on a drawn page: after a yes its figures play once more.

vi.mock('@/lib/designs/runtime/play', async (original) => ({ ...(await original<object>()), play: vi.fn(async () => {}) }));

const labels = INVITATION_LABELS.en;
const SESSIONS = [
    { id: 'ceremony', title: 'Ceremony', when: '18:00' },
    { id: 'party', title: 'Party', when: '20:30' },
];
const FIGURE = '<button class="lion" data-on-tap="bow" data-on-seen="toss" data-label="tiger"></button>';
const BODY = `<section data-section="parents"><div data-each="people"><b data-item data-text="name"></b></div>${FIGURE}</section>
<section data-section="rsvp">${FIGURE}<button data-on-tap="jump" data-label="tiger"></button><div data-app="rsvp"></div></section>`;

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
let pack: DesignPack;
beforeEach(async () => {
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    vi.stubGlobal('ResizeObserver', QuietObserver);
    Element.prototype.scrollIntoView = () => {};
    const small = await compileSmall({ body: BODY });
    expect(small.problems).toEqual([]);
    pack = small.pack!;
    vi.mocked(play).mockClear();
    vi.useFakeTimers();
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete (Element.prototype as Partial<Element>).scrollIntoView;
});

type PageProps = { send?: RsvpSender; sessions?: RsvpSessionChoice[]; still?: boolean; editing?: boolean };
const Page = ({ send, sessions, still = false, editing = false }: PageProps) => {
    const drawing = { pack, urls: {}, lang: 'en', ctx: {} } as const;
    const parts = { rsvp: () => <RsvpPart labels={labels} send={send} sessions={sessions} /> };
    return (
        <DesignRoot pack={pack} urls={{}} lang="el" titleFont="Georgia" bodyFont="Georgia" still={still} editing={editing}>
            <DesignSection {...drawing} name="parents" id="parents" values={{ texts: {}, items: [{ id: 'a', texts: { name: { shown: 'Ann' } } }] }} />
            <DesignSection {...drawing} name="rsvp" id="rsvp" values={{ texts: {}, items: [] }} parts={parts} />
        </DesignRoot>
    );
};
const reply = async (answer = labels.rsvpYes) => {
    fireEvent.change(screen.getByLabelText(labels.rsvpName), { target: { value: 'Maria' } });
    fireEvent.change(screen.getByLabelText(labels.rsvpPhone), { target: { value: '6900000000' } });
    fireEvent.click(screen.getByRole('radio', { name: answer }));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: labels.rsvpSubmit })));
};
const wait = (time: number) => act(async () => void vi.advanceTimersByTime(time));
const lion = () => document.querySelector<HTMLElement>('[data-dz-section="rsvp"] .dz-lion');

describe('after a reply that was sent', () => {
    it('what played when the reply was first seen plays once more, half a second after a yes', async () => {
        render(<Page />);
        await reply();
        await wait(499);
        expect(play).not.toHaveBeenCalled();
        await wait(1);
        expect(vi.mocked(play).mock.calls).toEqual([[lion(), 'toss']]);
        await wait(20_000);
        expect(play).toHaveBeenCalledTimes(1);
    });

    it('waits for the reply to be saved', async () => {
        let save = () => {};
        const send = vi.fn<RsvpSender>(() => new Promise((resolve) => (save = () => resolve({ ok: true }))));
        render(<Page send={send} />);
        await reply();
        await wait(5_000);
        expect(play).not.toHaveBeenCalled();
        await act(async () => save());
        await wait(500);
        expect(play).toHaveBeenCalledTimes(1);
    });

    it.each<[string, PageProps, string]>([
        ['after a no', {}, labels.rsvpNo],
        ['when it wasn’t saved', { send: async () => ({ ok: false, message: 'No more places' }) }, labels.rsvpYes],
        ['when sending failed', { send: () => Promise.reject(new Error('down')) }, labels.rsvpYes],
        ['with movement off', { still: true }, labels.rsvpYes],
        ['for a host who edits', { editing: true }, labels.rsvpYes],
    ])('nothing plays %s', async (_, props, answer) => {
        render(<Page {...props} />);
        await reply(answer);
        await wait(5_000);
        expect(play).not.toHaveBeenCalled();
    });

    it.each([
        ['one yes among the sessions is a yes', [false, true], 1],
        ['no to every session is a no', [false, false], 0],
    ])('%s', async (_, answers, times) => {
        render(<Page sessions={SESSIONS} />);
        answers.forEach((isComing, index) =>
            fireEvent.click(document.querySelector(`[name="session-${SESSIONS[index].id}"][value="${isComing ? 'yes' : 'no'}"]`)!),
        );
        await reply();
        expect(screen.getByRole('img', { name: labels.rsvpThanks })).toBeTruthy();
        await wait(500);
        expect(play).toHaveBeenCalledTimes(times);
    });

    it('nothing is left behind when the page is left before that', async () => {
        const { unmount } = render(<Page />);
        await reply();
        await wait(300);
        const figure = lion()!;
        unmount();
        await wait(5_000);
        expect(play).not.toHaveBeenCalled();
        expect(figure.dataset.play).toBeUndefined();
        expect(vi.getTimerCount()).toBe(0);
    });
});
