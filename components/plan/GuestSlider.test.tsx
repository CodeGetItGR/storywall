import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GuestSlider } from '@/components/plan/GuestSlider';
import en from '@/messages/en.json';

afterEach(cleanup);

function setup(value: number, stops = [50, 100, 200]) {
    const onChange = vi.fn();
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <h2 id="question">How many guests?</h2>
            <GuestSlider stops={stops} value={value} labelledBy="question" onChangeAction={onChange} />
        </NextIntlClientProvider>,
    );
    return { onChange, slider: screen.getByRole('slider', { name: 'How many guests?' }) as HTMLInputElement };
}

describe('GuestSlider', () => {
    it('has one step for each number on sale, and says the picked one in words', () => {
        const { slider } = setup(100);
        expect([slider.min, slider.max, slider.step, slider.value]).toEqual(['0', '2', '1', '1']);
        expect(slider).toHaveAttribute('aria-valuetext', 'Up to 100 guests');
        expect(screen.getByText('Up to 100 guests')).toHaveAttribute('aria-hidden', 'true');
    });

    it('answers with the number of guests of the step it is moved to', () => {
        const { onChange, slider } = setup(100);
        fireEvent.change(slider, { target: { value: '2' } });
        expect(onChange).toHaveBeenLastCalledWith(200);
        fireEvent.change(slider, { target: { value: '0' } });
        expect(onChange).toHaveBeenLastCalledWith(50);
    });

    it('stands on the first when the number is no longer on sale', () => {
        expect(setup(150).slider.value).toBe('0');
    });
});
