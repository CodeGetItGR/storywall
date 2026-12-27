import { act, cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { PROOF_EVENT, type ProofEvent } from '@/components/designs/proof/proofEvent';
import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, measure } from '@/lib/designs/compile/testDesign';
import { coverValues } from '@/lib/designs/values/cover';
import en from '@/messages/en.json';

vi.mock('@/components/designs/proof/proofFont', () => ({ proofFont: { style: { fontFamily: 'Playpen Sans' } } }));
vi.mock('@/lib/designs/values/cover', { spy: true });

let design: ProofDesign;
beforeAll(async () => {
    design = { ...(await compileDesign(circusFiles(), { measure })), urls: {} };
});

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    vi.stubGlobal('ResizeObserver', QuietObserver);
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

const draw = (props: Partial<Parameters<typeof DesignProof>[0]> = {}) =>
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <DesignProof design={design} lang="el" still {...props} />
        </NextIntlClientProvider>,
    );
const sections = () => [...document.querySelectorAll('[data-dz-section]')].map((section) => section.getAttribute('data-dz-section'));
const section = (name: string) => document.querySelector<HTMLElement>(`[data-dz-section="${name}"]`)!;

describe('the page of the circus', () => {
    it('has its sections in the order of the designer’s page', () => {
        draw();
        expect(sections()).toEqual(['cover', 'invitation', 'countdown', 'parents', 'godparents', 'places']);
    });

    it('can draw some of them alone', () => {
        draw({ sections: ['godparents', 'cover'] });
        expect(sections()).toEqual(['cover', 'godparents']);
    });

    it('gives the cover the event’s name, its moment and a way to the reply', () => {
        draw({ sections: ['cover'] });
        const cover = within(section('cover'));
        expect(cover.getByRole('heading', { level: 1, name: PROOF_EVENT.title })).toBeTruthy();
        expect(section('cover').querySelector('.dz-when')).toHaveTextContent('Κυριακή 9 Μαΐου 2027 8:00 μ.μ.');
        expect(cover.getByRole('link')).toBeTruthy();
        expect(cover.getAllByRole('button')).toHaveLength(3);
    });

    it('says nothing of a moment the event doesn’t have', () => {
        draw({ sections: ['cover'], event: { ...PROOF_EVENT, startAt: null } });
        expect(section('cover').querySelector('.dz-when')).toBeNull();
    });

    it('draws the hosts’ poem line by line, and no cloud without one', () => {
        draw({ sections: ['invitation'] });
        expect(section('invitation').querySelector('.dz-puff p')!.textContent!.split('\n')).toHaveLength(4);
        cleanup();
        draw({ sections: ['invitation'], event: { ...PROOF_EVENT, poem: '' } });
        expect(section('invitation').querySelector('.dz-puff')).toBeNull();
        expect(screen.getAllByRole('button')).toHaveLength(1);
    });
});

describe('the countdown', () => {
    // As they are read aloud: a number is drawn figure by figure beside its text.
    const numbers = () =>
        [...section('countdown').querySelectorAll('.dz-unit')].map((unit) => [
            unit.querySelector('.dz-number .dz_sr')?.textContent,
            unit.querySelector('.dz-word')?.textContent,
        ]);

    it('counts down to the event, each number with the design’s word for it', () => {
        vi.useFakeTimers({ now: Date.parse('2027-05-08T18:58:50+03:00') });
        draw({ sections: ['countdown'] });
        expect(numbers()).toEqual([
            ['1', 'ημέρες'],
            ['01', 'ώρες'],
            ['01', 'λεπτά'],
            ['10', 'δεύτερα'],
        ]);
        cleanup();
        draw({ sections: ['countdown'], lang: 'en' });
        expect(numbers().map(([, word]) => word)).toEqual(['days', 'hours', 'minutes', 'seconds']);
    });

    // Once a second, for as long as the page is open.
    it('draws nothing else again when it ticks', () => {
        vi.useFakeTimers({ now: Date.parse('2027-05-08T18:58:50+03:00') });
        draw();
        const changes = new MutationObserver(() => {});
        changes.observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
        vi.mocked(coverValues).mockClear();
        act(() => vi.advanceTimersByTime(1000));
        const changed = changes.takeRecords().map(({ target }) => target.parentElement?.closest('.dz_text'));
        expect(new Set(changed)).toEqual(new Set([section('countdown').querySelector('.dz_text-seconds')]));
        expect(numbers()[3]).toEqual(['09', 'δεύτερα']);
        expect(coverValues).not.toHaveBeenCalled();
    });

    it('isn’t there while the event has no date', () => {
        draw({ event: { ...PROOF_EVENT, startAt: null } });
        expect(sections()).not.toContain('countdown');
    });
});

describe('the map cards', () => {
    const cards = () => [...section('places').querySelectorAll<HTMLElement>('.dz_item')];
    const pictureOf = (card: HTMLElement) => within(card).getByRole('img').getAttribute('alt');
    // The sample's sessions, each somewhere else.
    const at = (...places: (string | null)[]): ProofEvent => ({
        ...PROOF_EVENT,
        sessions: PROOF_EVENT.sessions!.slice(0, places.length).map((one, index) => ({ ...one, locationName: places[index] })),
    });

    it('say what is held where, with a way to each place', () => {
        draw({ sections: ['places'] });
        expect(cards().map((card) => within(card).getByRole('heading', { level: 3 }).textContent)).toEqual([
            'Το μυστήριο της βάπτισης',
            'Φαγητό και παιχνίδια για παιδιά',
        ]);
        expect(cards().map((card) => within(card).getByRole('link').getAttribute('aria-label'))).toEqual([
            'Χάρτης, Ξωκλήσι Αγίου Γεωργίου',
            'Χάρτης, Κτήμα Μεγάλη Σκηνή',
        ]);
        expect(cards().map((card) => new URL(within(card).getByRole<HTMLAnchorElement>('link').href).searchParams.get('query'))).toEqual([
            'Ξωκλήσι Αγίου Γεωργίου',
            'Κτήμα Μεγάλη Σκηνή',
        ]);
    });

    it('show the chapel for the ceremony and the party tent anywhere else', () => {
        draw({ sections: ['places'], event: at('Ξωκλήσι', 'Κήπος', 'Κτήμα') });
        expect(cards().map(pictureOf)).toEqual(['Ξωκλήσι με μπλε τρούλο', 'Σκηνή με στρωμένο τραπέζι', 'Σκηνή με στρωμένο τραπέζι']);
    });

    // The event's own place, before it has a schedule.
    it('are named after the place when nothing is said to be held there', () => {
        const location = { name: 'Κτήμα', address: 'Πεύκων 1', mapsUrl: null };
        draw({ sections: ['places'], event: { ...PROOF_EVENT, sessions: null, location } });
        const [card] = cards();
        expect(within(card).getByRole('heading', { level: 3 }).textContent).toBe('Κτήμα');
        expect(within(card).getAllByText('Κτήμα')).toHaveLength(1);
        expect(within(card).getByText('Πεύκων 1')).toBeTruthy();
    });

    it('aren’t there while the event has no place', () => {
        const event = { ...at(null, null), location: { name: null, address: null, mapsUrl: null } };
        draw({ event });
        expect(sections()).not.toContain('places');
    });
});
