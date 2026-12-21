import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useFeedBlockSelection } from '@/hooks/useFeedBlockSelection';
import type { InvitationSection } from '@/lib/invitation/sections';

const section = (id: string) => ({ id, type: 'faq' }) as InvitationSection;
const START = [section('cover'), section('a'), section('tool')];

function setup(startOn: string | null = null) {
    const openSettings = vi.fn();
    const closeSettings = vi.fn();
    const canSet = (item: InvitationSection) => item.id !== 'tool';
    const hook = renderHook(
        ({ sections, settingsOf }: { sections: InvitationSection[]; settingsOf: string | null }) =>
            useFeedBlockSelection(sections, { startOn, settingsOf, canSet, openSettings, closeSettings }),
        { initialProps: { sections: START, settingsOf: null as string | null } },
    );
    return { ...hook, openSettings, closeSettings };
}

afterEach(() => {
    document.body.replaceChildren();
});

describe('useFeedBlockSelection', () => {
    it('starts on nothing, or on the block asked for', () => {
        expect(setup().result.current.selected).toBeNull();
        expect(setup('cover').result.current.selectedId).toBe('cover');
    });

    it('selects a block, opening nothing, and lets go of one that is removed', () => {
        const { result, rerender, openSettings } = setup();
        act(() => result.current.select('a'));
        expect(result.current.selectedId).toBe('a');
        expect(openSettings).not.toHaveBeenCalled();
        rerender({ sections: [START[0]], settingsOf: null });
        expect(result.current.selected).toBeNull();
    });

    it('moves open settings to the next block, and closes them on one with nothing to set', () => {
        const { result, rerender, openSettings, closeSettings } = setup('cover');
        rerender({ sections: START, settingsOf: 'cover' });
        act(() => result.current.select('a'));
        expect(openSettings).toHaveBeenCalledExactlyOnceWith('a');
        rerender({ sections: START, settingsOf: 'a' });
        act(() => result.current.select('tool'));
        expect(closeSettings).toHaveBeenCalledTimes(1);
    });

    it('selects a block just added and brings it into view once drawn', () => {
        const { result, rerender } = setup();
        const frame = document.createElement('div');
        frame.dataset.editorSection = 'new';
        frame.scrollIntoView = vi.fn();
        document.body.append(frame);
        act(() => result.current.selectAdded('new'));
        rerender({ sections: [...START, section('new')], settingsOf: null });
        expect(result.current.selectedId).toBe('new');
        expect(frame.scrollIntoView).toHaveBeenCalledTimes(1);
    });
});
