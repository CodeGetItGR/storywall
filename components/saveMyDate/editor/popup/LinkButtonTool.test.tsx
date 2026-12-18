import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LinkButtonTool } from '@/components/saveMyDate/editor/popup/LinkButtonTool';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { EventFieldSource } from '@/lib/invitation/eventLinks';
import type { LinkButtonTarget } from '@/lib/invitation/linkButtons';
import en from '@/messages/en.json';

beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const settings = en.InvitationEditor.sectionSettings;
const fieldLinks = { settings: '/s', rsvp: '/r', schedule: '/sch' };

function renderTool(target: LinkButtonTarget, lock: EventFieldSource | null = null) {
    const edit = vi.fn();
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <LinkButtonTool
                target={target}
                edit={edit as unknown as InvitationEditorState['edit']}
                className="theme-btn"
                lock={lock}
                fieldLinks={fieldLinks}
            />
        </NextIntlClientProvider>,
    );
    return edit;
}

const website: LinkButtonTarget = { kind: 'stay', sectionId: 's1', itemId: 'i1', field: 'website', value: '', label: 'Website' };

describe('LinkButtonTool', () => {
    it('greys an empty link and opens its field in the popup', () => {
        renderTool(website);
        const button = screen.getByRole('button', { name: 'Website' });
        expect(button.hasAttribute('data-empty')).toBe(true);
        fireEvent.click(button);
        expect(screen.getByRole('dialog', { name: 'Website' })).toBeTruthy();
        expect(screen.getByRole('textbox')).toBeTruthy();
    });

    it('saves on Done', () => {
        const edit = renderTool(website);
        fireEvent.click(screen.getByRole('button', { name: 'Website' }));
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'https://hotel.gr' } });
        fireEvent.click(screen.getByRole('button', { name: settings.done }));
        expect(edit).toHaveBeenCalledTimes(1);
    });

    it('shows the map hint under a map link', () => {
        renderTool({ kind: 'place', sectionId: 's1', field: 'ceremonyMap', value: '', label: 'Map' });
        fireEvent.click(screen.getByRole('button', { name: 'Map' }));
        expect(screen.getByText(settings.mapHint)).toBeTruthy();
    });

    it('shows a feed place the event note and no field', () => {
        renderTool({ kind: 'eventPlace', source: 'schedule', label: 'Map' });
        fireEvent.click(screen.getByRole('button', { name: 'Map' }));
        expect(screen.getByText(en.InvitationEditor.eventLock.note, { exact: false })).toBeTruthy();
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('shows the event note in place of the field when the event has the place', () => {
        renderTool({ kind: 'place', sectionId: 's1', field: 'ceremonyMap', value: 'x', label: 'Map' }, 'settings');
        fireEvent.click(screen.getByRole('button', { name: 'Map' }));
        expect(screen.getByText(en.InvitationEditor.eventLock.note, { exact: false })).toBeTruthy();
        expect(screen.queryByRole('textbox')).toBeNull();
    });
});
