import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ScrollButtons } from '@/components/designs/parts/ScrollButtons';
import { layRow, stubScrolling } from '@/lib/designs/runtime/testScroll';

let section: HTMLElement;
let place: HTMLElement;
beforeEach(() => {
    stubScrolling();
    section = document.body.appendChild(document.createElement('div'));
    section.setAttribute('data-dz-section', 'schedule');
});
afterEach(() => {
    cleanup();
    section.remove();
    vi.unstubAllGlobals();
});

// The buttons stand in the same section as the row they move, wherever the designer puts them.
function draw(row: Partial<Parameters<typeof layRow>[1]> = {}) {
    const laid = layRow(section, { items: 5, itemWidth: 264, padding: 20, width: 390, stops: 'center', ...row });
    place = section.appendChild(document.createElement('div'));
    render(<ScrollButtons previous="Προηγούμενο" next="Επόμενο" />, { container: place });
    const move = (left: number) =>
        act(() => {
            laid.scroller.scrollLeft = left;
            laid.scroller.dispatchEvent(new Event('scroll'));
        });
    return { ...laid, move };
}
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const off = () => screen.getAllByRole('button').map((one) => one.getAttribute('aria-disabled') === 'true');

it('has two buttons a design can dress, each off at its end', () => {
    const { move, max } = draw();
    expect(screen.getAllByRole('button').every((one) => one.matches('.dz_button[data-part="button"]'))).toBe(true);
    expect(off()).toEqual([true, false]);
    move(300);
    expect(off()).toEqual([false, false]);
    move(max);
    expect(off()).toEqual([false, true]);
});

it('moves the row by one', () => {
    const { scroller, move } = draw();
    fireEvent.click(button('Επόμενο'));
    expect(vi.mocked(scroller.scrollTo)).toHaveBeenLastCalledWith({ left: 221, behavior: 'smooth' });
    move(900);
    fireEvent.click(button('Επόμενο'));
    fireEvent.click(button('Προηγούμενο'));
    expect(vi.mocked(scroller.scrollTo)).toHaveBeenLastCalledWith(expect.objectContaining({ left: expect.any(Number) as number }));
    expect(scroller.scrollLeft).toBeLessThan(900);
});

// A browser takes the focus from a button that gets disabled, and on an iPhone the next Tab starts at the top of the page.
it('keeps the keyboard’s focus at its end, where it does nothing', () => {
    const { scroller, move, max } = draw();
    const next = button('Επόμενο');
    next.focus();
    move(max);
    expect(off()).toEqual([false, true]);
    expect(next.disabled).toBe(false);
    expect(document.activeElement).toBe(next);
    fireEvent.click(next);
    expect(vi.mocked(scroller.scrollTo)).not.toHaveBeenCalled();
});

it('is there at once with movement off', () => {
    section.classList.add('dz_still');
    const { scroller } = draw();
    fireEvent.click(button('Επόμενο'));
    expect(vi.mocked(scroller.scrollTo)).toHaveBeenLastCalledWith({ left: 221, behavior: 'instant' });
});

it('is gone when all of the row shows, and comes back when it doesn’t', async () => {
    const { add } = draw({ items: 1 });
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    await act(async () => {
        add();
        await new Promise((done) => setTimeout(done));
    });
    expect(off()).toEqual([true, false]);
});
