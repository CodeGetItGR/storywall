import { cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { PROOF_EVENT } from '@/components/designs/proof/proofEvent';
import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, measure } from '@/lib/designs/compile/testDesign';
import en from '@/messages/en.json';

vi.mock('@/components/designs/proof/proofFont', () => ({ proofFont: { style: { fontFamily: 'Playpen Sans' } } }));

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
afterEach(cleanup);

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
        expect(sections()).toEqual(['cover', 'invitation', 'parents', 'godparents']);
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
