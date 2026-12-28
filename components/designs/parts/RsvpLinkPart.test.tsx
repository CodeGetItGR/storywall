import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { DesignSection } from '@/components/designs/DesignSection';
import { RsvpLinkPart } from '@/components/designs/parts/RsvpLinkPart';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import type { DesignPack } from '@/lib/designs/format';

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
const scrolled = vi.fn();
beforeEach(() => {
    scrolled.mockReset();
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    Element.prototype.scrollIntoView = function (this: Element, how) {
        scrolled(this, how);
    };
});
afterEach(cleanup);

async function replyPack(id = ''): Promise<DesignPack> {
    const body = `<section data-section="rsvp" ${id && `id="${id}"`}><div data-app="rsvp"></div></section>`;
    return (await compileSmall({ body, json: { texts: {} } })).pack!;
}
const design = (pack: DesignPack, still = false) => (
    <div className={still ? 'dz_still' : undefined}>
        <div className="dz_root">
            <RsvpLinkPart label="Θα έρθετε;" />
            <DesignSection pack={pack} urls={{}} name="rsvp" id="reply" values={{ texts: {}, items: [] }} lang="el" ctx={{}} />
        </div>
    </div>
);

it('leads to the reply, also without scripts', async () => {
    render(design(await replyPack()));
    const link = screen.getByRole<HTMLAnchorElement>('link', { name: 'Θα έρθετε;' });
    const reply = document.querySelector('[data-dz-section="rsvp"]');
    expect(document.querySelector(link.getAttribute('href')!)).toBe(reply);
    expect(fireEvent.click(link)).toBe(false);
    expect(scrolled).toHaveBeenCalledExactlyOnceWith(reply, { behavior: 'smooth', block: 'start' });
});

// Whoever uses a keyboard goes on from there, and not from the top of the page.
it('takes the focus along', async () => {
    render(design(await replyPack()));
    fireEvent.click(screen.getByRole('link'));
    expect(document.activeElement).toBe(document.querySelector('[data-dz-section="rsvp"]'));
});

// Left focusable, the section would take the focus from a click on an empty place in it, and the next Tab would start from
// its top.
it('and only until the guest presses something there', async () => {
    render(design(await replyPack()));
    fireEvent.click(screen.getByRole('link'));
    const reply = document.querySelector('[data-dz-section="rsvp"]')!;
    expect(reply).toHaveAttribute('tabindex', '-1');
    fireEvent.pointerDown(reply);
    expect(reply).not.toHaveAttribute('tabindex');
});

it('is there at once with movement off', async () => {
    render(design(await replyPack(), true));
    fireEvent.click(screen.getByRole('link'));
    expect(scrolled.mock.calls[0][1]).toMatchObject({ behavior: 'auto' });
});

it('finds the reply of its own design, whatever the designer calls it', async () => {
    const [plain, named] = [await replyPack(), await replyPack('come')];
    render([design(plain), design(named)].map((one, index) => <div key={index}>{one}</div>));
    const [, second] = screen.getAllByRole('link');
    fireEvent.click(second);
    expect((scrolled.mock.calls[0][0] as Element).id).toBe('dz-come');
});

// Opened in a new tab, or on a page without the reply, it is a link like any other.
it('leaves alone what isn’t a plain tap', async () => {
    render(design(await replyPack()));
    expect(fireEvent.click(screen.getByRole('link'), { ctrlKey: true })).toBe(true);
    cleanup();
    render(<RsvpLinkPart label="Θα έρθετε;" />);
    expect(fireEvent.click(screen.getByRole('link'))).toBe(true);
    expect(scrolled).not.toHaveBeenCalled();
});
