import { cleanup, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';

import { SiteFaq } from '@/components/site/shared/SiteFaq';
import en from '@/messages/en.json';

const ITEMS = [
    { q: 'Do guests need an app?', a: 'No. </script> stays text.' },
    { q: 'How long does it stay online?', a: '12 months.' },
];

// The server's HTML: what Google reads.
function mount(size: 'home' | 'product') {
    document.body.innerHTML = renderToStaticMarkup(
        <NextIntlClientProvider locale="en" messages={en}>
            <SiteFaq heading="Good to know" intro="Answers." items={ITEMS} size={size} />
        </NextIntlClientProvider>,
    );
}

afterEach(cleanup);

describe('SiteFaq', () => {
    it.each(['home', 'product'] as const)('has every answer in the HTML (%s)', (size) => {
        mount(size);
        expect(document.querySelectorAll('#faq details')).toHaveLength(2);
        expect(document.querySelectorAll('details')[1]).toHaveTextContent('12 months.');
        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Good to know');
    });

    it('numbers the questions on the home page', () => {
        mount('home');
        expect(document.querySelector('summary')).toHaveTextContent('01Do guests need an app?');
    });

    it('gives Google the same questions', () => {
        mount('product');
        const data = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!);
        expect(data).toMatchObject({ '@context': 'https://schema.org', '@type': 'FAQPage' });
        expect(
            data.mainEntity.map((entry: { name: string; acceptedAnswer: { text: string } }) => ({ q: entry.name, a: entry.acceptedAnswer.text })),
        ).toEqual(ITEMS);
    });
});
