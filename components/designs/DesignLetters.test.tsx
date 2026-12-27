import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignSection } from '@/components/designs/DesignSection';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import { peopleValues } from '@/lib/designs/values/people';
import type { DesignedSection } from '@/lib/designs/values/types';
import type { TextRenderer } from '@/lib/invitation/textEditing';

// A text drawn letter by letter (data-letters), so each can have its own colour and movement.

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => vi.stubGlobal('IntersectionObserver', QuietObserver));
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

async function drawTitle(title: string) {
    const body = '<section data-section="cover"><h1 data-text="title" data-letters></h1><p data-text="date"></p></section>';
    const { pack } = await compileSmall({ body, json: { texts: {} } });
    const values = { texts: { title: { shown: title } }, items: [] };
    render(<DesignSection pack={pack!} urls={{}} name="cover" id="section-1" values={values} lang="el" ctx={{}} />);
    return document.querySelector('h1')!;
}
const words = (title: Element) => [...title.querySelectorAll('.dz_word')].map((word) => [...word.children].map((letter) => letter.textContent));
const numbers = (title: Element) => [...title.querySelectorAll<HTMLElement>('[data-letter]')].map((letter) => letter.style.getPropertyValue('--i'));

it('gives every letter its own element, numbered across the whole text', async () => {
    const title = await drawTitle('Εύα & Άρης');
    expect(words(title)).toEqual([['Ε', 'ύ', 'α'], ['&'], ['Ά', 'ρ', 'η', 'ς']]);
    expect(numbers(title)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7']);
    // The design's own styles reach a letter.
    expect(title.querySelectorAll('[data-letter].dz')).toHaveLength(8);
});

it('is read once, as one text', async () => {
    await drawTitle('Εύα & Άρης');
    expect(screen.getByRole('heading', { name: 'Εύα & Άρης' })).toBeTruthy();
});

it('keeps the spaces and the line breaks between the words', async () => {
    const title = await drawTitle('Εύα\nκαι  Άρης');
    expect(title.querySelector('[aria-hidden]')?.textContent).toBe('Εύα\nκαι  Άρης');
});

// A line may end after a hyphen, as it does in any text.
it('lets a double name break at its hyphen', async () => {
    const title = await drawTitle('Άννα-Μαρία');
    expect(words(title).map((word) => word.join(''))).toEqual(['Άννα-', 'Μαρία']);
});

it('keeps together what a reader sees as one letter', async () => {
    // An accent of its own, and a family
    const [accent, family] = ['α\u0301', '\u{1F468}\u200D\u{1F469}\u200D\u{1F466}'];
    expect(words(await drawTitle(`${accent}ν ${family}`))).toEqual([[accent, 'ν'], [family]]);
    cleanup();
    // An older browser knows no letters like these, and still draws all of them.
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined });
    const title = await drawTitle(`Εύα \u{1F388}`);
    expect(words(title)).toEqual([['Ε', 'ύ', 'α'], ['\u{1F388}']]);
});

describe('a name of the event', () => {
    async function drawNames(renderText?: TextRenderer, color?: string) {
        const body = '<section data-section="godparents"><div data-each="people"><b data-item data-text="name" data-letters></b></div></section>';
        const { pack } = await compileSmall({ body, json: { texts: {} } });
        const section = proofDocument().sections.find((one): one is DesignedSection => one.type === 'godparents')!;
        const [first] = section.type === 'godparents' ? section.data.godparents : [];
        if (color) section.textStyles = { [`godparents.${first.id}.name`]: { color } };
        const values = peopleValues(section, {}, 'el', Boolean(renderText));
        render(
            <DesignSection
                pack={pack!}
                urls={{}}
                name="godparents"
                id={section.id}
                values={values}
                section={section}
                lang="el"
                ctx={{ renderText }}
            />,
        );
    }

    it('is typed as a whole', async () => {
        await drawNames(({ value, tag: Tag }) => <Tag>{value}</Tag>);
        expect(screen.getByText('Ελένη')).toBeTruthy();
        expect(document.querySelector('[data-letter]')).toBeNull();
    });

    // The design colours its letters one by one, and the host's choice stands on the text around them.
    it('has the colour the host chose in every letter', async () => {
        await drawNames(undefined, '#123456');
        const colors = [...document.querySelectorAll('b')].map((name) =>
            [...name.querySelectorAll<HTMLElement>('[data-letter]')].map((one) => one.style.color),
        );
        expect(colors[0]).toEqual(Array(5).fill('inherit'));
        expect(colors[1]).toEqual(Array(5).fill(''));
    });
});
