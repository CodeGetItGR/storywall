import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { LinkPart } from '@/components/designs/parts/LinkPart';

afterEach(cleanup);

const HREF = 'https://www.google.com/maps/search/?api=1&query=Ξωκλήσι';

// Several on one page look the same, so each is read with its own place.
it('opens the map in a new tab, and says of which place', () => {
    render(<LinkPart href={HREF} label="Χάρτης" place="Ξωκλήσι Αγίου Γεωργίου" />);
    const link = screen.getByRole('link', { name: 'Χάρτης, Ξωκλήσι Αγίου Γεωργίου' });
    expect([link.getAttribute('href'), link.getAttribute('target'), link.textContent]).toEqual([HREF, '_blank', 'Χάρτης']);
    expect(link.getAttribute('rel')).toContain('noopener');
});

it('is one of the parts a design dresses as a button', () => {
    render(<LinkPart href={HREF} label="Χάρτης" place="Κτήμα" />);
    expect(screen.getByRole('link').matches('.dz_button[data-part="button"]')).toBe(true);
});
